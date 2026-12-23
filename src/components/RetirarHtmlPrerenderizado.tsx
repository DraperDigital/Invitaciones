import { useLayoutEffect } from 'react';
import { ID_PRERENDER } from '../lib/htmlPrerenderizado';

/**
 * Se monta junto a la página, dentro del mismo Suspense: cuando la página real ya está lista,
 * retira la copia estática antes del siguiente pintado, sin parpadeo.
 */
export default function RetirarHtmlPrerenderizado(): null {
    useLayoutEffect(() => {
        document.getElementById(ID_PRERENDER)?.remove();
    }, []);
    return null;
}
