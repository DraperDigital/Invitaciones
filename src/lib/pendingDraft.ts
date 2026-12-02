import { supabase } from './supabase';
import { getLayoutForEventType } from './sectionRegistry';
import { THEME_PRESET_PROFILES, getDefaultShowHeroPhoto } from './themePresets';
import { trackEvent } from './analytics';
import type { WizardData } from '../pages/EventWizard';

const STORAGE_KEY = 'invitto_pending_draft_v1';
const DRAFT_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export interface PendingDraftRecord {
  data: WizardData;
  plan?: string | null;
  coupon?: string | null;
  updatedAt: number;
}

export interface ClaimDraftResult {
  eventId: string;
  slug: string;
  plan?: string | null;
  coupon?: string | null;
}

const EVENT_TYPE_PRESETS: Record<string, Record<string, boolean>> = {
  infantil: {
    showMap: true,
    showWhatsAppRSVP: true,
    showCountdown: true,
    showDetails: true,
    showItinerary: false,
    showGallery: false,
    showGifts: false,
  },
  xv: {
    showDetails: true,
    showItinerary: true,
    showGallery: true,
    showMap: true,
    showWhatsAppRSVP: true,
    showCountdown: true,
    showGifts: false,
  },
  wedding: {
    showDetails: true,
    showItinerary: true,
    showMap: true,
    showWhatsAppRSVP: true,
    showCountdown: true,
    showGifts: true,
    showGallery: false,
  },
  birthday: {
    showMap: true,
    showWhatsAppRSVP: true,
    showCountdown: true,
    showDetails: false,
    showItinerary: false,
    showGallery: false,
    showGifts: false,
  },
  bautizo: {
    showMap: true,
    showWhatsAppRSVP: true,
    showCountdown: true,
    showDetails: true,
    showItinerary: false,
    showGallery: false,
    showGifts: true,
  },
  primera_comunion: {
    showMap: true,
    showWhatsAppRSVP: true,
    showCountdown: true,
    showDetails: true,
    showItinerary: false,
    showGallery: false,
    showGifts: true,
  },
  confirmacion: {
    showMap: true,
    showWhatsAppRSVP: true,
    showCountdown: true,
    showDetails: true,
    showItinerary: false,
    showGallery: false,
    showGifts: false,
  },
  fin_de_ano: {
    showMap: true,
    showWhatsAppRSVP: true,
    showCountdown: true,
    showDetails: true,
    showItinerary: true,
    showGallery: true,
    showGifts: false,
  },
  navidad: {
    showMap: true,
    showWhatsAppRSVP: true,
    showCountdown: true,
    showDetails: true,
    showItinerary: true,
    showGallery: true,
    showGifts: false,
  },
  baby_shower: {
    showMap: true,
    showWhatsAppRSVP: true,
    showCountdown: true,
    showDetails: false,
    showItinerary: false,
    showGallery: true,
    showGifts: true,
  },
  gender_reveal: {
    showMap: true,
    showWhatsAppRSVP: true,
    showCountdown: true,
    showDetails: true,
    showItinerary: false,
    showGallery: true,
    showGifts: true,
  },
  graduacion: {
    showMap: true,
    showWhatsAppRSVP: true,
    showCountdown: true,
    showDetails: true,
    showItinerary: true,
    showGallery: false,
    showGifts: false,
  },
  corporate: {
    showMap: true,
    showWhatsAppRSVP: true,
    showCountdown: true,
    showDetails: true,
    showItinerary: true,
    showGallery: false,
    showGifts: false,
  },
  other: {
    showMap: true,
    showWhatsAppRSVP: true,
    showCountdown: true,
    showDetails: true,
    showItinerary: false,
    showGallery: false,
    showGifts: false,
  },
};

export function savePendingDraft(
  data: WizardData,
  opts?: { plan?: string | null; coupon?: string | null }
): void {
  try {
    const existing = readPendingDraft();
    const record: PendingDraftRecord = {
      data,
      plan: opts?.plan !== undefined ? opts.plan : existing?.plan ?? null,
      coupon: opts?.coupon !== undefined ? opts.coupon : existing?.coupon ?? null,
      updatedAt: Date.now(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
  } catch {
    // Ignore storage quota / private mode errors
  }
}

export function readPendingDraft(): PendingDraftRecord | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PendingDraftRecord;
    if (!parsed || typeof parsed !== 'object' || !parsed.data) return null;
    if (Date.now() - (parsed.updatedAt || 0) > DRAFT_TTL_MS) {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function hasPendingDraft(): boolean {
  const draft = readPendingDraft();
  return Boolean(draft?.data?.title?.trim());
}

export function clearPendingDraft(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

async function uploadDataUrlHeroIfNeeded(
  eventId: string,
  rawUrl?: string
): Promise<string | undefined> {
  if (!rawUrl || !rawUrl.trim()) return undefined;
  if (!rawUrl.startsWith('data:image/')) return rawUrl;

  try {
    const res = await fetch(rawUrl);
    const blob = await res.blob();
    const ext = (blob.type.split('/')[1] || 'jpg').replace(/[^a-z0-9]/gi, '') || 'jpg';
    const path = `events/${eventId}/hero-${Date.now()}.${ext}`;
    const { error: uploadError } = await supabase.storage
      .from('event-images')
      .upload(path, blob, { upsert: true, contentType: blob.type || 'image/jpeg' });
    if (uploadError) return undefined;
    const { data: urlData } = supabase.storage.from('event-images').getPublicUrl(path);
    return urlData.publicUrl;
  } catch {
    return undefined;
  }
}

/**
 * Persists a WizardData draft into invitto.events owned by `userId`.
 * Reuses the exact event creation contract (slug normalization, presets, theme_config, RLS).
 */
export async function createEventDraftForUser(
  userId: string,
  data: WizardData,
  opts?: { plan?: string | null; coupon?: string | null }
): Promise<ClaimDraftResult> {
  // Resolve valid future date (if user didn't pick one yet, default to 30 days ahead)
  let eventDate = data.date_time ? new Date(data.date_time) : new Date(Date.now() + 30 * 86400000);
  if (Number.isNaN(eventDate.getTime()) || eventDate < new Date()) {
    eventDate = new Date(Date.now() + 30 * 86400000);
  }

  // Enforce max 3 unpublished drafts per account (DATA-01)
  const { count, error: countError } = await supabase
    .from('events')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('is_published', false);

  if (!countError && (count || 0) >= 3) {
    throw new Error(
      'Tienes 3 borradores sin publicar. Publica o elimina uno antes de crear otro.'
    );
  }

  const eventId = crypto.randomUUID();
  const eventPreset = EVENT_TYPE_PRESETS[data.event_type] || EVENT_TYPE_PRESETS.other;
  const layoutOrder = getLayoutForEventType(data.event_type);
  const titleClean = (data.title || 'Mi Invitación').trim();

  const normalizedTitle = titleClean
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');

  const generatedSlug = `${normalizedTitle || 'evento'}-${crypto.randomUUID().slice(0, 5)}`;
  const effectiveShowGifts = data.showGifts ?? data.show_gifts ?? eventPreset.showGifts;
  const rawHeroImage = data.hero_image_url || data.heroImage || undefined;
  const effectiveHeroImage = await uploadDataUrlHeroIfNeeded(eventId, rawHeroImage);
  const showHeroPhotoDefault = getDefaultShowHeroPhoto(data.theme, data.event_type);
  const effectiveShowHeroPhoto = effectiveHeroImage ? true : showHeroPhotoDefault;
  const profile = THEME_PRESET_PROFILES[data.theme] || THEME_PRESET_PROFILES.classic;

  const insertPayload = {
    id: eventId,
    title: titleClean,
    event_type: data.event_type as any,
    date_time: eventDate.toISOString(),
    venue_name: data.venue_name,
    venue_address: data.venue_address,
    maps_link: data.maps_link,
    dress_code: data.dress_code,
    rsvp_deadline: data.rsvp_deadline ? new Date(data.rsvp_deadline).toISOString() : null,
    user_id: userId,
    is_published: false,
    theme_config: {
      theme: data.theme,
      primary_color: profile.primaryColor,
      accent_color: profile.accentColor,
      card_bg_color: profile.cardBgColor,
      hero_text_color: profile.heroTextColor,
      hero_bg_color: profile.heroBgColor,
      typography_preset: profile.typographyPreset,
      misa_name: data.misa_name,
      misa_address: data.misa_address,
      misa_maps_link: data.misa_maps_link,
      misa_time: data.misa_time,
      venue_time: data.venue_time,
      hotel_name: data.hotel_name,
      hotel_address: data.hotel_address,
      hotel_code: data.hotel_code,
      hotels: data.hotel_name
        ? [{ name: data.hotel_name, address: data.hotel_address, code: data.hotel_code }]
        : undefined,
      hero_image_url: effectiveHeroImage,
      heroImage: effectiveHeroImage,
      showHeroPhoto: effectiveShowHeroPhoto,
      show_hero_photo: effectiveShowHeroPhoto,
      ...eventPreset,
      showGifts: effectiveShowGifts,
      show_gifts: effectiveShowGifts,
      gift_registry_type: data.gift_registry_type,
      gift_message: data.gift_message,
      sectionOrder: layoutOrder,
      show_closing_message: true,
    },
    slug: generatedSlug,
  };

  const { error } = await supabase.from('events').insert(insertPayload);
  if (error) throw error;

  trackEvent('generate_lead', {
    event_type: data.event_type,
    theme: data.theme,
    event_id: eventId,
  });

  return {
    eventId,
    slug: generatedSlug,
    plan: opts?.plan ?? null,
    coupon: opts?.coupon ?? null,
  };
}

let inFlightClaim: Promise<ClaimDraftResult | null> | null = null;

/**
 * Claims the pending anonymous draft stored in localStorage for the newly authenticated user.
 * Deduplicated against concurrent calls (e.g. StrictMode double-effect or OAuth callback).
 */
export async function claimPendingDraftForUser(userId: string): Promise<ClaimDraftResult | null> {
  if (inFlightClaim) return inFlightClaim;

  const draft = readPendingDraft();
  if (!draft || !draft.data?.title?.trim()) return null;

  inFlightClaim = (async () => {
    try {
      const result = await createEventDraftForUser(userId, draft.data, {
        plan: draft.plan,
        coupon: draft.coupon,
      });
      clearPendingDraft();
      return result;
    } finally {
      inFlightClaim = null;
    }
  })();

  return inFlightClaim;
}
