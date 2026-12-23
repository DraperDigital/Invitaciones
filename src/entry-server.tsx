import { renderToReadableStream } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import App from './App';
import { BLOG_POSTS } from './pages/blog/data/blogData';

export const rutasBlog = BLOG_POSTS.map((post) => `/blog/${post.slug}`);

/** Devuelve el HTML de una ruta pública. Solo se usa al compilar (build/htmlPorRuta.ts). */
export async function render(ruta: string): Promise<string> {
    let fallo: unknown;
    const stream = await renderToReadableStream(
        <HelmetProvider>
            <App router={(children) => <StaticRouter location={ruta}>{children}</StaticRouter>} />
        </HelmetProvider>,
        {
            // Todo en línea: sin fragmentos que dependan de JavaScript para colocarse.
            progressiveChunkSize: Number.POSITIVE_INFINITY,
            onError: (error) => {
                fallo = error;
            },
        },
    );
    await stream.allReady;
    const html = await new Response(stream).text();
    if (fallo) throw fallo;
    return html;
}
