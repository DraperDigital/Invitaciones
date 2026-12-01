import { CANONICAL_TEMPLATES } from '../lib/themePresets';

export const DEFAULT_EVENT_COVER = '/og-invitation.jpg';

const TEMPLATE_THUMBNAIL_BY_ID: Record<string, string> = Object.fromEntries(
  CANONICAL_TEMPLATES.filter((t) => Boolean(t.thumbnail)).map((t) => [t.id, t.thumbnail!])
);

// Plantillas especiales / privadas que no están en el catálogo público pero tienen portada propia
const EXTRA_TEMPLATE_COVERS: Record<string, string> = {
  'dulce-espera': '/images/templates/dulce-espera.jpg',
};

const EVENT_TYPE_LABELS: Record<string, string> = {
  wedding: 'Boda',
  boda: 'Boda',
  xv: 'XV Años',
  birthday: 'Cumpleaños',
  cumpleanos: 'Cumpleaños',
  infantil: 'Infantil',
  baby_shower: 'Baby Shower',
  gender_reveal: 'Revelación',
  bautizo: 'Bautizo',
  comunion: 'Primera Comunión',
  graduacion: 'Graduación',
  navidad: 'Posada / Navidad',
  fin_de_ano: 'Fin de Año',
  corporate: 'Corporativo',
  other: 'Evento',
};

function isUsableImageUrl(val: unknown): val is string {
  if (typeof val !== 'string') return false;
  const trimmed = val.trim();
  if (!trimmed) return false;
  if (/\.(mp4|webm|mov|m4v)(\?|$)/i.test(trimmed)) return false;
  return true;
}

/**
 * Resuelve la portada de la tarjeta del evento en el dashboard:
 * 1. Foto de portada subida por el anfitrión (hero_image_url / heroImage)
 * 2. Primera foto válida de su galería
 * 3. Portada / screenshot real de la plantilla elegida
 * 4. Sobre dorado elegante (/og-invitation.jpg) — nunca fotos genéricas de Unsplash
 */
export function getEventCardCover(themeConfig?: Record<string, any> | null): string {
  const cfg = themeConfig || {};

  if (isUsableImageUrl(cfg.hero_image_url)) return cfg.hero_image_url.trim();
  if (isUsableImageUrl(cfg.heroImage)) return cfg.heroImage.trim();

  const gallery = cfg.gallery_images || cfg.galleryImages || cfg.gallery;
  if (Array.isArray(gallery)) {
    for (const item of gallery) {
      const candidate = typeof item === 'string' ? item : item?.url;
      if (isUsableImageUrl(candidate)) return candidate.trim();
    }
  }

  const themeId = typeof cfg.theme === 'string' ? cfg.theme.trim().toLowerCase() : '';
  if (themeId) {
    if (EXTRA_TEMPLATE_COVERS[themeId]) return EXTRA_TEMPLATE_COVERS[themeId];
    if (TEMPLATE_THUMBNAIL_BY_ID[themeId]) return TEMPLATE_THUMBNAIL_BY_ID[themeId];
  }

  return DEFAULT_EVENT_COVER;
}

export function formatEventTypeLabel(eventType?: string | null): string {
  if (!eventType) return 'Evento';
  const key = eventType.trim().toLowerCase();
  if (EVENT_TYPE_LABELS[key]) return EVENT_TYPE_LABELS[key];
  return eventType.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}
