/* Íconos de línea compartidos (Memorias, Monograma) */
import type { JSX } from 'react';
const S = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
export const ICONS: Record<string, JSX.Element> = {
    iglesia: <svg viewBox="0 0 64 64" {...S}><path d="M32 6v10M28 10h8" /><path d="M20 30l12-12 12 12" /><path d="M22 28v26h20V28" /><path d="M29 54V44a3 3 0 0 1 6 0v10" /><path d="M10 54V40l12-8M54 54V40l-12-8" /><path d="M14 46h4M46 46h4M6 54h52" /><circle cx="32" cy="34" r="3" /></svg>,
    copas: <svg viewBox="0 0 64 64" {...S}><path d="M14 12h14l-1 12a6 6 0 0 1-12 0z" /><path d="M21 30v16M15 46h12" /><path d="M36 14l13-4 3 12a6 6 0 0 1-11 4z" /><path d="M46 28l4 15M44 44l11-3" /><path d="M30 6l2-3M34 8l3-2M28 4V1" /><path d="M16 18h10M38 17l10-3" /></svg>,
    anillos: <svg viewBox="0 0 64 64" {...S}><circle cx="25" cy="38" r="13" /><circle cx="25" cy="38" r="10" /><circle cx="40" cy="38" r="13" /><circle cx="40" cy="38" r="10" /><path d="M36 22l4-6 4 6-4 3z" /><path d="M48 12l2-3M52 16l3-1M30 14l-2-3" /></svg>,
    plato: <svg viewBox="0 0 64 64" {...S}><circle cx="32" cy="34" r="16" /><circle cx="32" cy="34" r="10" /><path d="M8 16v12a3 3 0 0 0 6 0V16M11 16v40" /><path d="M54 16c-4 4-4 14 0 16v24" /></svg>,
    disco: <svg viewBox="0 0 64 64" {...S}><path d="M32 4v12" /><circle cx="32" cy="36" r="18" /><path d="M14 36h36M17 27h30M17 45h30M32 18v36" /><path d="M24 20c-4 10-4 22 0 32M40 20c4 10 4 22 0 32" /><path d="M52 12l1-3M56 16l3-1M10 14l-2-3" /></svg>,
    ubicacion: <svg viewBox="0 0 64 64" {...S}><path d="M32 56s-16-16-16-30a16 16 0 0 1 32 0c0 14-16 30-16 30z" /><path d="M32 20c-2-3-7-2-7 2 0 4 7 8 7 8s7-4 7-8c0-4-5-5-7-2z" /><path d="M20 58h24" /></svg>,
    pastel: <svg viewBox="0 0 64 64" {...S}><path d="M14 54V40h36v14M10 54h44" /><path d="M18 40V28h28v12" /><path d="M14 46c4 3 8 3 12 0s8-3 12 0 8 3 12 0M18 33c4 3 8 3 12 0s8-3 12 0" /><path d="M32 28v-8M32 14c-2 2-2 4 0 6 2-2 2-4 0-6z" /></svg>,
    camara: <svg viewBox="0 0 64 64" {...S}><rect x="8" y="16" width="32" height="38" rx="2" transform="rotate(-8 24 35)" /><rect x="26" y="12" width="32" height="38" rx="2" transform="rotate(8 42 31)" /><path d="M42 26c-2-3-7-2-7 2 0 4 7 8 7 8s7-4 7-8c0-4-5-5-7-2z" /></svg>,
    musica: <svg viewBox="0 0 64 64" {...S}><path d="M22 44V16l26-6v28" /><circle cx="17" cy="44" r="5" /><circle cx="43" cy="38" r="5" /><path d="M22 24l26-6" /><path d="M52 50l3 3M10 26l-3-2M56 22l3-2" /></svg>,
    coctel: <svg viewBox="0 0 64 64" {...S}><path d="M14 10h36L32 32z" /><path d="M20 16h24" /><path d="M32 32v18M22 54c4-3 16-3 20 0" /><circle cx="44" cy="12" r="4" /><path d="M41 9l-3-6" /><path d="M28 40c-6 2-10 6-8 10M36 40c6 2 10 6 8 10" /></svg>,
    vals: <svg viewBox="0 0 64 64" {...S}><circle cx="26" cy="10" r="4" /><circle cx="38" cy="12" r="3.5" /><path d="M26 14v12l-4 10M38 16l-4 10" /><path d="M22 18l10 4 8-6" /><path d="M34 26c4 6 6 14 4 26-6 2-14 2-22-2 2-10 6-18 10-22" /><path d="M24 36l-2 20M30 34l2 22" /></svg>,
    corazon: <svg viewBox="0 0 64 64" {...S}><path d="M32 54S8 40 8 24a12 12 0 0 1 24-4 12 12 0 0 1 24 4c0 16-24 30-24 30z" /></svg>,
    cubiertos: <svg viewBox="0 0 64 64" {...S}><path d="M22 6v14a5 5 0 0 0 10 0V6M27 6v52" /><path d="M44 6c-6 6-6 18 0 22v30" /><path d="M18 40c6 4 14 4 20 0" opacity=".6" /></svg>,
    llegada: <svg viewBox="0 0 64 64" {...S}><path d="M10 54h44M14 54V22h36v32" /><path d="M10 22l22-14 22 14" /><path d="M27 54V38h10v16" /><path d="M20 30h4M40 30h4" /></svg>,
};

export const pickIcon = (txt: string, idx: number) => {
    const t = txt.toLowerCase();
    if (/pastel|torta/.test(t)) return 'pastel';
    if (/ceremonia|misa|iglesia|capilla|civil|votos/.test(t)) return 'anillos';
    if (/vals|baile de/.test(t)) return 'vals';
    if (/termina|fin de|cierre|despedida/.test(t)) return 'corazon';
    if (/brindis|c[oó]ctel|bebida|champ/.test(t)) return 'copas';
    if (/cena|plato|banquete|comida|men[uú]/.test(t)) return 'plato';
    if (/fiesta|baile|vals|m[uú]sica|dj|pista/.test(t)) return 'disco';
    if (/llegada|recepci[oó]n|bienvenida|lugar|ubicaci/.test(t)) return 'ubicacion';
    return ['ubicacion', 'anillos', 'copas', 'plato', 'disco'][idx % 5];
};

