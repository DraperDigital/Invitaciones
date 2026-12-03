import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import {
  DEMO_EVENT_ID,
  DEMO_RESET_EVENT,
  demoAddGift,
  demoDeleteGift,
  demoToggleThanked,
  demoUpdateGift,
  demoUpdateRegistryConfig,
  getDemoState,
} from '../lib/demoAccount';
import type {
  GiftRegistry,
  RegistryGift,
  RegistryReservation,
  ShippingAddress,
} from '../types/database.types';

export type GiftFormInput = {
  title: string;
  store_name?: string | null;
  store_url?: string | null;
  image_url?: string | null;
  price_mxn?: number | null;
  quantity?: number;
};

export type RegistryConfigInput = {
  is_visible: boolean;
  welcome_message: string | null;
} & ShippingAddress;

export type LinkMetadataResult = {
  store_name: string | null;
  title: string | null;
  image_url: string | null;
  price_mxn: number | null;
};

const KNOWN_STORES: Array<[RegExp, string]> = [
  [/liverpool\.com/i, 'Liverpool'],
  [/amazon\.com/i, 'Amazon MX'],
  [/mercadolibre\.com/i, 'Mercado Libre'],
  [/elpalaciodehierro\.com/i, 'Palacio de Hierro'],
  [/walmart\.com/i, 'Walmart'],
  [/coppel\.com/i, 'Coppel'],
  [/ikea\.com/i, 'IKEA'],
  [/sears\.com/i, 'Sears'],
  [/costco\.com/i, 'Costco'],
  [/homedepot\.com/i, 'The Home Depot'],
  [/crateandbarrel\.com/i, 'Crate & Barrel'],
  [/westelm\.com/i, 'West Elm'],
  [/williams-sonoma\.com/i, 'Williams Sonoma'],
  [/zarahome\.com/i, 'Zara Home'],
  [/sanborns\.com/i, 'Sanborns'],
  [/suburbia\.com/i, 'Suburbia'],
];

export function inferStoreFromUrl(rawUrl: string): string | null {
  try {
    const normalized = /^https?:\/\//i.test(rawUrl.trim())
      ? rawUrl.trim()
      : `https://${rawUrl.trim()}`;
    const host = new URL(normalized).hostname.replace(/^www\./i, '');
    for (const [pattern, label] of KNOWN_STORES) {
      if (pattern.test(host)) return label;
    }
    const base = host.split('.')[0];
    if (!base) return null;
    return base.charAt(0).toUpperCase() + base.slice(1);
  } catch {
    return null;
  }
}

export function normalizeHttpUrl(rawUrl?: string | null): string | null {
  if (!rawUrl || !rawUrl.trim()) return null;
  const trimmed = rawUrl.trim();
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

function inferTitleFromUrlSlug(rawUrl: string): string | null {
  try {
    const parsed = new URL(normalizeHttpUrl(rawUrl) || '');
    const segments = parsed.pathname
      .split('/')
      .map((s) => decodeURIComponent(s).trim())
      .filter((s) => s.length >= 6 && !/^(dp|gp|p|producto|tienda|pdp|item|articulo|MLM\d+)$/i.test(s));
    const best = segments.find((s) => s.includes('-'));
    if (!best) return null;
    const cleaned = best
      .replace(/[-_]+/g, ' ')
      .replace(/\b\d{5,}\b/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (cleaned.length < 4) return null;
    return cleaned.charAt(0).toUpperCase() + cleaned.slice(1, 100);
  } catch {
    return null;
  }
}

export function useGiftRegistry(eventId: string | undefined, enabled: boolean) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [registry, setRegistry] = useState<GiftRegistry | null>(null);
  const [gifts, setGifts] = useState<RegistryGift[]>([]);
  const [reservations, setReservations] = useState<RegistryReservation[]>([]);
  const [error, setError] = useState<string | null>(null);

  const isMockBackend = !import.meta.env.VITE_SUPABASE_URL;
  const isDemoEvent = eventId === DEMO_EVENT_ID;

  const load = useCallback(async () => {
    if (!eventId || !enabled) {
      setLoading(false);
      return;
    }

    if (isDemoEvent) {
      const demo = getDemoState();
      setRegistry(demo.registry);
      setGifts(demo.gifts);
      setReservations(demo.reservations);
      setError(null);
      setLoading(false);
      return;
    }

    if (isMockBackend) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const { data: regData, error: regErr } = await supabase
        .from('registries')
        .select('*')
        .eq('event_id', eventId)
        .maybeSingle();

      if (regErr) throw regErr;

      if (!regData) {
        setRegistry(null);
        setGifts([]);
        setReservations([]);
        return;
      }

      const typedReg = regData as GiftRegistry;
      setRegistry(typedReg);

      const { data: giftsData, error: giftsErr } = await supabase
        .from('registry_gifts')
        .select('*')
        .eq('registry_id', typedReg.id)
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: true });

      if (giftsErr) throw giftsErr;

      const typedGifts = (giftsData || []) as RegistryGift[];
      setGifts(typedGifts);

      if (typedGifts.length === 0) {
        setReservations([]);
        return;
      }

      const giftIds = typedGifts.map((g) => g.id);
      const { data: resData, error: resErr } = await supabase
        .from('registry_reservations')
        .select('*')
        .in('gift_id', giftIds)
        .order('created_at', { ascending: false });

      if (resErr) throw resErr;
      setReservations((resData || []) as RegistryReservation[]);
    } catch (err: any) {
      console.error('[useGiftRegistry] load error:', err);
      setError(err?.message || 'No pudimos cargar tu mesa de regalos.');
    } finally {
      setLoading(false);
    }
  }, [eventId, enabled, isMockBackend, isDemoEvent]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!isDemoEvent) return;
    const onReset = () => load();
    window.addEventListener(DEMO_RESET_EVENT, onReset);
    return () => window.removeEventListener(DEMO_RESET_EVENT, onReset);
  }, [isDemoEvent, load]);

  const ensureRegistry = useCallback(async (): Promise<GiftRegistry> => {
    if (registry) return registry;
    if (!eventId) throw new Error('Evento no seleccionado');

    if (isDemoEvent) {
      const reg = getDemoState().registry;
      setRegistry(reg);
      return reg;
    }

    if (isMockBackend) {
      const mock: GiftRegistry = {
        id: 'mock-registry-id',
        event_id: eventId,
        is_visible: false,
        welcome_message: null,
        ship_to_name: null,
        ship_street: null,
        ship_colonia: null,
        ship_zip: null,
        ship_city: null,
        ship_state: null,
        ship_references: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      setRegistry(mock);
      return mock;
    }

    const { data, error: upsertErr } = await supabase
      .from('registries')
      .upsert({ event_id: eventId }, { onConflict: 'event_id' })
      .select('*')
      .single();

    if (upsertErr || !data) {
      throw new Error(upsertErr?.message || 'No se pudo inicializar la mesa de regalos');
    }

    const created = data as GiftRegistry;
    setRegistry(created);
    return created;
  }, [eventId, registry, isMockBackend, isDemoEvent]);

  const fetchLinkMetadata = useCallback(async (rawUrl: string): Promise<LinkMetadataResult> => {
    const normalized = normalizeHttpUrl(rawUrl);
    const inferredStore = inferStoreFromUrl(rawUrl);
    const fallbackTitle = normalized ? inferTitleFromUrlSlug(normalized) : null;

    if (!normalized || isMockBackend || isDemoEvent) {
      return {
        store_name: inferredStore,
        title: fallbackTitle,
        image_url: null,
        price_mxn: null,
      };
    }

    try {
      const { data, error: fnErr } = await supabase.functions.invoke('fetch-product-metadata', {
        body: { url: normalized },
      });
      if (!fnErr && data?.ok) {
        return {
          store_name: inferredStore,
          title: typeof data.title === 'string' && data.title.trim() ? data.title.trim() : fallbackTitle,
          image_url: typeof data.image_url === 'string' && data.image_url.trim() ? data.image_url.trim() : null,
          price_mxn: typeof data.price_mxn === 'number' && Number.isFinite(data.price_mxn) ? data.price_mxn : null,
        };
      }
    } catch {
      // Best-effort: never block gift creation if scraping fails or function isn't deployed
    }

    return {
      store_name: inferredStore,
      title: fallbackTitle,
      image_url: null,
      price_mxn: null,
    };
  }, [isMockBackend, isDemoEvent]);

  const addGift = useCallback(async (input: GiftFormInput): Promise<RegistryGift> => {
    setSaving(true);
    try {
      const reg = await ensureRegistry();
      const normalizedUrl = normalizeHttpUrl(input.store_url);
      const payload = {
        registry_id: reg.id,
        title: input.title.trim(),
        store_name: input.store_name?.trim() || (normalizedUrl ? inferStoreFromUrl(normalizedUrl) : null),
        store_url: normalizedUrl,
        image_url: normalizeHttpUrl(input.image_url),
        price_mxn: input.price_mxn != null && Number.isFinite(input.price_mxn) ? input.price_mxn : null,
        quantity: Math.max(1, Math.floor(input.quantity || 1)),
        sort_order: gifts.length,
        is_active: true,
      };

      if (isDemoEvent) {
        const created = demoAddGift(payload);
        setGifts(getDemoState().gifts);
        return created;
      }

      if (isMockBackend) {
        const mockGift: RegistryGift = {
          id: `mock-gift-${Date.now()}`,
          ...payload,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        setGifts((prev) => [...prev, mockGift]);
        return mockGift;
      }

      const { data, error: insErr } = await supabase
        .from('registry_gifts')
        .insert(payload)
        .select('*')
        .single();

      if (insErr || !data) {
        throw new Error(insErr?.message || 'No se pudo agregar el regalo');
      }

      const created = data as RegistryGift;
      setGifts((prev) => [...prev, created]);
      return created;
    } finally {
      setSaving(false);
    }
  }, [ensureRegistry, gifts.length, isMockBackend, isDemoEvent]);

  const updateGift = useCallback(async (giftId: string, input: GiftFormInput): Promise<RegistryGift> => {
    setSaving(true);
    try {
      const normalizedUrl = normalizeHttpUrl(input.store_url);
      const patch = {
        title: input.title.trim(),
        store_name: input.store_name?.trim() || (normalizedUrl ? inferStoreFromUrl(normalizedUrl) : null),
        store_url: normalizedUrl,
        image_url: normalizeHttpUrl(input.image_url),
        price_mxn: input.price_mxn != null && Number.isFinite(input.price_mxn) ? input.price_mxn : null,
        quantity: Math.max(1, Math.floor(input.quantity || 1)),
      };

      if (isDemoEvent) {
        const updated = demoUpdateGift(giftId, patch);
        if (!updated) throw new Error('Regalo no encontrado');
        setGifts(getDemoState().gifts);
        return updated;
      }

      if (isMockBackend) {
        let updatedMock: RegistryGift | null = null;
        setGifts((prev) =>
          prev.map((g) => {
            if (g.id !== giftId) return g;
            updatedMock = { ...g, ...patch, updated_at: new Date().toISOString() };
            return updatedMock;
          })
        );
        if (!updatedMock) throw new Error('Regalo no encontrado');
        return updatedMock;
      }

      const { data, error: updErr } = await supabase
        .from('registry_gifts')
        .update(patch)
        .eq('id', giftId)
        .select('*')
        .single();

      if (updErr || !data) {
        throw new Error(updErr?.message || 'No se pudo actualizar el regalo');
      }

      const updated = data as RegistryGift;
      setGifts((prev) => prev.map((g) => (g.id === giftId ? updated : g)));
      return updated;
    } finally {
      setSaving(false);
    }
  }, [isMockBackend, isDemoEvent]);

  const deleteGift = useCallback(async (giftId: string): Promise<void> => {
    setSaving(true);
    try {
      if (isDemoEvent) {
        demoDeleteGift(giftId);
        const state = getDemoState();
        setGifts(state.gifts);
        setReservations(state.reservations);
        return;
      }

      if (isMockBackend) {
        setGifts((prev) => prev.filter((g) => g.id !== giftId));
        setReservations((prev) => prev.filter((r) => r.gift_id !== giftId));
        return;
      }

      const { error: delErr } = await supabase
        .from('registry_gifts')
        .delete()
        .eq('id', giftId);

      if (delErr) {
        throw new Error(delErr.message || 'No se pudo eliminar el regalo');
      }

      setGifts((prev) => prev.filter((g) => g.id !== giftId));
      setReservations((prev) => prev.filter((r) => r.gift_id !== giftId));
    } finally {
      setSaving(false);
    }
  }, [isMockBackend, isDemoEvent]);

  const saveConfig = useCallback(async (config: RegistryConfigInput): Promise<GiftRegistry> => {
    setSaving(true);
    try {
      const reg = await ensureRegistry();
      const cleanMessage = config.welcome_message?.trim()
        ? config.welcome_message.trim().slice(0, 300)
        : null;

      const patch = {
        is_visible: Boolean(config.is_visible),
        welcome_message: cleanMessage,
        ship_to_name: config.ship_to_name?.trim() || null,
        ship_street: config.ship_street?.trim() || null,
        ship_colonia: config.ship_colonia?.trim() || null,
        ship_zip: config.ship_zip?.trim() || null,
        ship_city: config.ship_city?.trim() || null,
        ship_state: config.ship_state?.trim() || null,
        ship_references: config.ship_references?.trim() || null,
      };

      if (isDemoEvent) {
        const updated = demoUpdateRegistryConfig(patch);
        setRegistry(updated);
        return updated;
      }

      if (isMockBackend) {
        const updated = { ...reg, ...patch, updated_at: new Date().toISOString() };
        setRegistry(updated);
        return updated;
      }

      const { data, error: updErr } = await supabase
        .from('registries')
        .update(patch)
        .eq('id', reg.id)
        .select('*')
        .single();

      if (updErr || !data) {
        throw new Error(updErr?.message || 'No se pudo guardar la configuración');
      }

      const updated = data as GiftRegistry;
      setRegistry(updated);
      return updated;
    } finally {
      setSaving(false);
    }
  }, [ensureRegistry, isMockBackend, isDemoEvent]);

  const toggleThanked = useCallback(async (reservationId: string, thanked: boolean): Promise<void> => {
    if (isDemoEvent) {
      demoToggleThanked(reservationId, thanked);
      setReservations(getDemoState().reservations);
      return;
    }

    if (isMockBackend) {
      setReservations((prev) =>
        prev.map((r) =>
          r.id === reservationId
            ? { ...r, thanked, thanked_at: thanked ? new Date().toISOString() : null }
            : r
        )
      );
      return;
    }

    const { data, error: rpcErr } = await supabase.rpc('mark_thanked', {
      p_reservation_id: reservationId,
      p_thanked: thanked,
    });

    if (rpcErr || !data?.id) {
      throw new Error(rpcErr?.message || 'No se pudo actualizar el estado de agradecimiento');
    }

    setReservations((prev) =>
      prev.map((r) =>
        r.id === reservationId
          ? { ...r, thanked: Boolean(data.thanked), thanked_at: data.thanked_at ?? null }
          : r
      )
    );
  }, [isMockBackend, isDemoEvent]);

  return {
    loading,
    saving,
    error,
    registry,
    gifts,
    reservations,
    reload: load,
    fetchLinkMetadata,
    addGift,
    updateGift,
    deleteGift,
    saveConfig,
    toggleThanked,
  };
}
