export const ID_PRERENDER = 'prerender';

/** ¿Sigue visible el HTML que entregó el servidor? */
export function hayHtmlPrerenderizado(): boolean {
    return typeof document !== 'undefined' && document.getElementById(ID_PRERENDER) !== null;
}
