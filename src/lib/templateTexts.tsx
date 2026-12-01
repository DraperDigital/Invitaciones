import { createContext, useCallback, useContext, type ReactNode } from 'react';

/**
 * Textos editables de las plantillas.
 *
 * Cada texto visible de una plantilla va envuelto en <T k="clave">Texto por defecto</T>.
 * El cliente lo cambia desde el editor (Portada → "Textos de esta plantilla") y se guarda en
 * theme_config.texts[tema][clave]. Si lo deja vacío, el texto se oculta.
 * scripts/audit-plantillas.mjs genera el catálogo de claves (templateTexts.schema.json) y
 * falla el build si aparece un texto fijo sin envolver.
 */

type Ctx = { theme: string; texts: Record<string, string> };
const TemplateTextsContext = createContext<Ctx>({ theme: '', texts: {} });

/* Registro de los textos que la plantilla mostró (clave → texto por defecto), para que el editor los liste. */
const registry = new Map<string, string>();
let registryTheme = '';
const register = (k: string, d: unknown) => { if (typeof d === 'string' && !registry.has(k)) registry.set(k, d); };
/** Textos de la plantilla actual en el orden en que aparecen. */
export function getTemplateTexts(): { key: string; label: string }[] {
    return [...registry.entries()].map(([key, label]) => ({ key, label }));
}

export function TemplateTextsProvider({ cfg, children }: { cfg: any; children: ReactNode }) {
    const theme: string = cfg?.theme || 'classic';
    const texts = (cfg?.texts && typeof cfg.texts === 'object' && cfg.texts[theme]) || {};
    if (theme !== registryTheme) { registry.clear(); registryTheme = theme; }
    return <TemplateTextsContext.Provider value={{ theme, texts }}>{children}</TemplateTextsContext.Provider>;
}

/** Texto editable. `k` es la clave; el contenido es el texto por defecto. */
export function T({ k, children }: { k: string; children?: ReactNode }) {
    const { texts } = useContext(TemplateTextsContext);
    register(k, typeof children === 'string' ? children : Array.isArray(children) ? children.join('') : '');
    const v = texts[k];
    if (v === undefined || v === null) return <>{children}</>;
    if (String(v).trim() === '') return null;
    return <>{v}</>;
}

/** Para textos que van en atributos o lógica: const t = useT(); t('clave', 'Por defecto') */
export function useT() {
    const { texts } = useContext(TemplateTextsContext);
    return useCallback((k: string, d: string) => {
        register(k, d);
        const v = texts[k];
        return v === undefined || v === null ? d : String(v);
    }, [texts]);
}
