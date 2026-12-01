import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const tsDeepmerge = require('ts-deepmerge')
if (tsDeepmerge && !tsDeepmerge.default && tsDeepmerge.merge) {
  tsDeepmerge.default = tsDeepmerge.merge
}

import prerender from '@prerenderer/rollup-plugin'
import Beasties from 'beasties'
import fs from 'node:fs'
import path from 'node:path'

/**
 * Beasties plugin to extract and inline critical CSS directly into dist/index.html
 * for fast first contentful paint (FCP) and optimal Speed Index.
 */
function beastiesPlugin(): Plugin {
  return {
    name: 'vite-plugin-beasties',
    enforce: 'post',
    apply: 'build',
    async closeBundle() {
      try {
        const beasties = new Beasties({
          path: path.resolve('dist'),
          publicPath: '/',
          pruneSource: false,
        });
        const indexPath = path.resolve('dist/index.html');
        if (fs.existsSync(indexPath)) {
          const rawHtml = fs.readFileSync(indexPath, 'utf-8');
          const inlinedHtml = await beasties.process(rawHtml);
          fs.writeFileSync(indexPath, inlinedHtml, 'utf-8');
          console.log('[Beasties] Critical CSS successfully inlined into dist/index.html');
        }
      } catch (err: any) {
        console.warn('[Beasties] Critical CSS inlining skipped:', err?.message || err);
      }
    },
  };
}

// Public routes to pre-render at build time. Each gets a real HTML file with
// per-route <title>, meta tags and JSON-LD baked in — crawlers no longer wait
// for JS hydration. Private/dynamic routes are intentionally excluded.
const PRERENDER_ROUTES = [
  '/',
  '/planes',
  '/ejemplos',
  '/faq',
  '/nosotros',
  '/contacto',
  '/concierge-service',
  '/terminos-y-condiciones',
  '/aviso-de-privacidad',
  '/cookies',
  // Pillar guides & SEO programmatic landing pages
  '/invitaciones-digitales-de-boda',
  '/planeador-de-bodas',
  '/invitaciones-digitales-boda',
  '/invitaciones-digitales-xv-anos',
  '/invitaciones-digitales-cumpleanos',
  '/invitaciones-digitales-infantiles',
  '/invitaciones-digitales-bautizo',
  '/invitaciones-digitales-primera-comunion',
  '/invitaciones-digitales-baby-shower',
  '/invitaciones-digitales-revelacion-de-genero',
  '/invitaciones-digitales-graduacion',
  '/invitaciones-digitales-cdmx',
  '/invitaciones-digitales-guadalajara',
  '/invitaciones-digitales-monterrey',
  '/invitaciones-digitales-leon',
  '/invitaciones-digitales-vs-papel',
  '/invitto-vs-paperless-post',
  '/invitto-vs-greenvelope',
  '/invitto-vs-otras-plataformas',
  '/comparativas',
  '/planes/clasica',
  '/planes/pro',
  '/planes/premium',
  '/planes/concierge',
  '/blog',
  '/blog/ventajas-invitaciones-digitales-boda',
  '/blog/confirmacion-invitados-xv-anos',
  '/blog/protocolo-invitaciones-digitales-whatsapp',
  '/blog/guia-texto-invitacion-boda',
  '/blog/invitaciones-digitales-vs-papel-ecologia',
]

const isPrerenderDisabled =
  process.env.DISABLE_PRERENDER === 'true' ||
  process.env.NO_PRERENDER === 'true' ||
  process.env.SKIP_PRERENDER === 'true';

/**
 * Wraps @prerenderer/rollup-plugin in a try-catch block so builds in headless/restricted
 * environments (e.g. Hostinger, Docker containers without Chromium shared libs) won't fail
 * the entire build process if Puppeteer cannot launch.
 */
function safePrerender(options: any): Plugin {
  const plugin = (prerender as any)(options) as Plugin;
  const origGenerateBundle = plugin.generateBundle;
  if (!origGenerateBundle) return plugin;

  return {
    ...plugin,
    async generateBundle(this: any, ...args: any[]) {
      try {
        if (typeof origGenerateBundle === 'function') {
          await origGenerateBundle.apply(this, args as any);
        }
      } catch (err: any) {
        console.warn(
          '[Prerender Plugin] Pre-rendering skipped (Puppeteer/Chromium unavailable in build environment):',
          err?.message || err
        );
      }
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    beastiesPlugin(),
    // Pre-rendering only runs during `vite build`, unless DISABLE_PRERENDER is set.
    ...(!isPrerenderDisabled ? [
      safePrerender({
        routes: PRERENDER_ROUTES,
        renderer: '@prerenderer/renderer-puppeteer',
        rendererOptions: {
          // Wait long enough for the React app to mount and helmet-async to inject tags.
          renderAfterTime: 1500,
          maxConcurrentRoutes: 2,
          args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-gpu',
            '--single-process',
            '--no-zygote',
          ],
        },
        postProcess(renderedRoute: { html: string }) {
          // Strip any localhost remnants picked up during pre-render.
          renderedRoute.html = renderedRoute.html.replace(
            /localhost:\d+/g,
            'invitto.com.mx'
          )
        },
      })
    ] : []),
  ],
  build: {
    // Target modern browsers — smaller, faster output
    target: 'es2020',
    chunkSizeWarningLimit: 500,
    rollupOptions: {
      output: {
        manualChunks: {
          // React core — never changes between deploys, maximizes CDN cache hits
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          // Supabase client — large and stable
          'supabase-vendor': ['@supabase/supabase-js'],
          // Framer Motion — heavy animation lib, only changes on upgrade
          'motion-vendor': ['framer-motion'],
          // Recharts — only loaded inside dashboard pages
          'charts-vendor': ['recharts'],
          // Date formatting — shared across many pages
          'date-vendor': ['date-fns'],
        },
      },
    },
  },
})
