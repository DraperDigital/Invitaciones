/**
 * Datos propios de cada plantilla que no son textos sueltos (ligas, paletas, listas, archivos).
 * El editor de la portada los muestra en "Datos de esta plantilla".
 * scripts/audit-plantillas.mjs falla el build si una plantilla lee un dato que no esté aquí
 * ni en el editor general.
 */

export type TemplateFieldType = 'text' | 'textarea' | 'url' | 'color' | 'colors' | 'faq' | 'image' | 'video';

export interface TemplateField {
    key: string;
    label: string;
    type: TemplateFieldType;
    help?: string;
    placeholder?: string;
}

const WEDDING_LAYERED = ['pase-abordar', 'sobre-marino', 'terciopelo-vino', 'azul-acuarela', 'editorial-bn', 'rosas-noche', 'salvia-eucalipto', 'malva-empolvado'];
const NAVIDAD_LAYERED = ['pueblo-papel', 'bordado-lujo', 'epoca-bonita', 'noche-velas', 'posada-mexicana', 'posada-linea', 'cuadros-escoceses', 'rayas-rojas', 'holly-jolly', 'casita-nevada', 'brindis-oro', 'globos-champana', 'noche-disco', 'cena-gala', 'cierre-brillante', 'perlas-champana', 'soiree-deco', 'esmoquin', 'fuegos-plata', 'arco-dorado', 'brillo-oro', 'monos-rojos', 'mesa-nochevieja'];

export const TEMPLATE_FIELDS: Record<string, TemplateField[]> = {
    memorias: [
        { key: 'misa_label', label: 'Título de la ceremonia', type: 'text', placeholder: 'Ceremonia' },
        { key: 'venue_label', label: 'Título de la fiesta', type: 'text', placeholder: 'Fiesta' },
        { key: 'instagram', label: 'Instagram o hashtag', type: 'text', placeholder: '@nuestraboda o #NuestraBoda', help: 'Si lo dejas vacío, la sección de Instagram no aparece.' },
        { key: 'instagram_text', label: 'Texto de Instagram', type: 'textarea' },
        { key: 'playlist_url', label: 'Liga de la playlist', type: 'url', placeholder: 'https://open.spotify.com/playlist/…', help: 'Si la dejas vacía, la sección de playlist no aparece.' },
        { key: 'playlist_text', label: 'Texto de la playlist', type: 'textarea' },
    ],
    medianoche: [
        { key: 'mn_blue', label: 'Color azul de la invitación', type: 'color', help: 'Cambia el azul de toda la invitación (fondos, tinte de las fotos y botones).' },
        { key: 'story_text', label: 'Nuestra historia', type: 'textarea' },
    ],
    relicario: [
        { key: 'rl_accent', label: 'Color de acento (corazón y detalles)', type: 'color' },
        { key: 'dress_palette', label: 'Paleta de colores de la vestimenta', type: 'colors' },
    ],
    lienzo: [
        { key: 'dress_palette', label: 'Paleta de colores de la vestimenta', type: 'colors' },
    ],
    monograma: [
        { key: 'couple_surname', label: 'Apellido para la apertura', type: 'text', placeholder: 'Ramírez', help: 'Aparece como "Sr. & Sra. …". Si lo dejas vacío salen sus nombres.' },
        { key: 'story_text', label: 'Nuestra historia', type: 'textarea' },
        { key: 'dress_palette', label: 'Paleta de colores de la vestimenta', type: 'colors' },
        { key: 'hotels_text', label: 'Texto de hospedaje', type: 'textarea' },
    ],
    olivo: [
        { key: 'couple_photo', label: 'Foto de "Nuestra historia"', type: 'image' },
        { key: 'faq', label: 'Preguntas frecuentes', type: 'faq' },
    ],
    'dulce-espera': [
        { key: 'baby_name', label: 'Nombre del bebé', type: 'text' },
        { key: 'end_time_label', label: 'Hora de término', type: 'text', placeholder: '10:00 p. m.' },
    ],
    hacienda: [
        { key: 'intro_video_sobre', label: 'Video del sobre (opcional)', type: 'video' },
        { key: 'intro_video_porton', label: 'Video del portón (opcional)', type: 'video' },
    ],
    rosas: [
        { key: 'intro_video_sobre', label: 'Video del sobre (opcional)', type: 'video' },
        { key: 'intro_video_porton', label: 'Video del libro (opcional)', type: 'video' },
    ],
    ...Object.fromEntries(WEDDING_LAYERED.map((t) => [t, [{ key: 'hero_phrase', label: 'Frase de la portada', type: 'textarea' as const }]])),
    ...Object.fromEntries(NAVIDAD_LAYERED.map((t) => [t, [{ key: 'hero_kicker', label: 'Frase superior de la portada', type: 'text' as const }]])),
};

/** Todas las claves declaradas (para la auditoría). */
export const ALL_TEMPLATE_FIELD_KEYS = [...new Set(Object.values(TEMPLATE_FIELDS).flat().map((f) => f.key))];
