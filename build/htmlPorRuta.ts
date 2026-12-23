import { build, type Plugin, type ResolvedConfig } from 'vite'
import react from '@vitejs/plugin-react'
import Beasties from 'beasties'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const SITIO = 'https://invitto.com.mx'

/** Direcciones alternas que muestran otra página; su canonical apunta a la principal. */
const ALIAS = [
  '/about', '/contact', '/concierge-service', '/terminos', '/terms', '/privacy', '/privacy-policy',
  '/guia-invitaciones-digitales-boda', '/planeador-de-eventos', '/guia-planeador-de-bodas',
]

const MARCA_HEAD = /<!--seo-->[\s\S]*?<!--\/seo-->/
const RAIZ = '<div id="root"></div>'

/** Separa las etiquetas del <head> del cuerpo que produce React. */
function separar(html: string): { head: string; body: string } {
  const head: string[] = []
  const body = html.replace(
    /<title[^>]*>[\s\S]*?<\/title>|<script type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>|<meta [^>]*>|<link [^>]*>/g,
    (tag, pos: number) => {
      // <title> dentro de un <svg> es accesibilidad, no el título de la página.
      if (tag.startsWith('<title') && html.lastIndexOf('<svg', pos) > html.lastIndexOf('</svg>', pos)) return tag
      head.push(tag.replace(/^<(\w+)/, '<$1 data-seo'))
      return ''
    },
  )
  return { head: head.join('\n    '), body }
}

/**
 * Escribe un HTML completo por cada página pública usando solo Node (sin Chrome, que en el
 * servidor de Hostinger no arranca). Salida:
 *   dist/index.html            portada
 *   dist/_paginas/<ruta>.html  resto de páginas públicas (las sirve .htaccess)
 *   dist/app.html              cascarón neutro para rutas privadas o dinámicas
 *
 * Las rutas salen de public/sitemap.xml. Si una falla, la compilación falla: publicar todas
 * las páginas con los datos de la portada es peor que no publicar.
 */
export function htmlPorRuta(): Plugin {
  let config: ResolvedConfig

  return {
    name: 'invitto-html-por-ruta',
    apply: 'build',
    enforce: 'post',
    configResolved(c) {
      config = c
    },
    async closeBundle(error?: Error) {
      if (error) return
      const raiz = config.root
      const dist = path.resolve(raiz, config.build.outDir)
      const tmp = path.resolve(raiz, 'node_modules/.invitto-ssr')

      await build({
        root: raiz,
        mode: config.mode,
        configFile: false,
        logLevel: 'warn',
        plugins: [react()],
        build: {
          ssr: 'src/entry-server.tsx',
          outDir: tmp,
          emptyOutDir: true,
          copyPublicDir: false,
          target: 'node18',
        },
      })

      const { render, rutasBlog } = (await import(
        `${pathToFileURL(path.join(tmp, 'entry-server.js')).href}?t=${Date.now()}`
      )) as { render: (ruta: string) => Promise<string>; rutasBlog: string[] }

      const plantilla = fs.readFileSync(path.join(dist, 'index.html'), 'utf-8')
      if (!MARCA_HEAD.test(plantilla) || !plantilla.includes(RAIZ)) {
        throw new Error('[html] index.html perdió la marca <!--seo--> o el <div id="root"></div> vacío')
      }

      const sitemap = fs.readFileSync(path.join(dist, 'sitemap.xml'), 'utf-8')
      const delSitemap = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1].replace(SITIO, '') || '/')
      const faltan = rutasBlog.filter((r) => !delSitemap.includes(r))
      if (faltan.length) throw new Error(`[html] artículos fuera de public/sitemap.xml: ${faltan.join(', ')}`)

      const beasties = new Beasties({ path: dist, publicPath: '/', pruneSource: false, logLevel: 'error' })
      const titulos = new Map<string, string>()

      for (const ruta of [...delSitemap, ...ALIAS]) {
        const { head, body } = separar(await render(ruta))
        const canonical = head.match(/rel="canonical" href="([^"]+)"/)?.[1]
        const titulo = head.match(/<title[^>]*>([\s\S]*?)<\/title>/)?.[1]
        const esAlias = ALIAS.includes(ruta)

        if (!canonical || !titulo || !/<h1[\s>]/.test(body)) {
          throw new Error(`[html] ${ruta} salió sin título, canonical o h1`)
        }
        if ((canonical === SITIO + ruta) === esAlias) {
          throw new Error(`[html] ${ruta} tiene canonical inesperada: ${canonical}`)
        }
        if (!esAlias) {
          const otra = titulos.get(titulo)
          if (otra) throw new Error(`[html] ${ruta} y ${otra} comparten título: ${titulo}`)
          titulos.set(titulo, ruta)
        }

        // Funciones como reemplazo: el contenido lleva "$499", que String.replace interpretaría.
        const html = plantilla
          .replace(MARCA_HEAD, () => head)
          .replace(RAIZ, () => `<div id="prerender">${body}</div>\n    ${RAIZ}`)
        const destino = path.join(dist, ruta === '/' ? 'index.html' : `_paginas${ruta}.html`)
        fs.mkdirSync(path.dirname(destino), { recursive: true })
        fs.writeFileSync(destino, await beasties.process(html), 'utf-8')
      }

      fs.writeFileSync(path.join(dist, 'app.html'), await beasties.process(plantilla), 'utf-8')
      console.log(`[html] ${delSitemap.length} páginas y ${ALIAS.length} alias generados`)
    },
  }
}
