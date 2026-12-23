import { useLayoutEffect } from 'react';

/**
 * El HTML que entrega el servidor ya trae título, canonical, etc. marcados con `data-seo`
 * (ver build/htmlPorRuta.ts). react-helmet-async 3 con React 19 agrega las etiquetas de la
 * página pero no retira las que ya existían, así que hay que quitarlas al montar la página:
 * si no, quedan dos títulos y dos canonical contradictorios.
 */
export function useRetirarSeoEstatico(): void {
    useLayoutEffect(() => {
        document.head.querySelectorAll('[data-seo]').forEach((el) => el.remove());

        return () => {
            // Las pantallas sin <Seo> (panel, checkout…) conservan al menos un título.
            const title = document.createElement('title');
            title.setAttribute('data-seo', '');
            title.textContent = 'Invitto';
            document.head.appendChild(title);
        };
    }, []);
}
