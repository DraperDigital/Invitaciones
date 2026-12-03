import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Check,
  CheckCircle2,
  Crown,
  ExternalLink,
  Eye,
  EyeOff,
  Gift,
  HeartHandshake,
  Link2,
  Loader2,
  Lock,
  MapPin,
  Pencil,
  Plus,
  Settings,
  ShoppingBag,
  Sparkles,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useFeatureAccess } from '../../hooks/useFeatureAccess';
import {
  inferStoreFromUrl,
  useGiftRegistry,
  type GiftFormInput,
  type RegistryConfigInput,
} from '../../hooks/useGiftRegistry';
import type { RegistryGift } from '../../types/database.types';
import { DEMO_EVENT_ID, DEMO_RESET_EVENT, getDemoState } from '../../lib/demoAccount';

type RegistryTab = 'productos' | 'fondos' | 'seguimiento';
type TrackingFilter = 'all' | 'pending' | 'thanked';

interface UserEventSummary {
  id: string;
  title: string;
  slug: string | null;
  theme_config?: any;
}

const formatMxn = (amount?: number | null) => {
  if (amount == null || !Number.isFinite(Number(amount))) return null;
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    maximumFractionDigits: 0,
  }).format(Number(amount));
};

const formatDateShort = (iso?: string | null) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' });
};

const isProOrAbove = (ev: { theme_config?: any }) => {
  const p = (ev.theme_config?.plan || ev.theme_config?.plan_tier || '').toLowerCase();
  return p === 'pro' || p === 'personalized' || p === 'personalizado' || p === 'premium' || p === 'concierge';
};

const EMPTY_GIFT_FORM = {
  title: '',
  store_name: '',
  store_url: '',
  image_url: '',
  price_mxn: '',
  quantity: '1',
};

const EMPTY_CONFIG_FORM: RegistryConfigInput = {
  is_visible: false,
  welcome_message: '',
  ship_to_name: '',
  ship_street: '',
  ship_colonia: '',
  ship_zip: '',
  ship_city: '',
  ship_state: '',
  ship_references: '',
};

const GiftRegistryPage: React.FC = () => {
  const { id: routeEventId } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, isDemoMode } = useAuth();
  const toast = useToast();

  const isMockBackend = !import.meta.env.VITE_SUPABASE_URL;

  const [userEvents, setUserEvents] = useState<UserEventSummary[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [eventId, setEventId] = useState<string | undefined>(
    routeEventId || searchParams.get('event') || undefined
  );
  const [activeTab, setActiveTab] = useState<RegistryTab>('productos');
  const [trackingFilter, setTrackingFilter] = useState<TrackingFilter>('all');

  // Quick link input + Add/Edit modal
  const [quickLink, setQuickLink] = useState('');
  const [fetchingMeta, setFetchingMeta] = useState(false);
  const [giftModalOpen, setGiftModalOpen] = useState(false);
  const [editingGift, setEditingGift] = useState<RegistryGift | null>(null);
  const [giftForm, setGiftForm] = useState(EMPTY_GIFT_FORM);
  const [deletingGiftId, setDeletingGiftId] = useState<string | null>(null);
  const [togglingThankId, setTogglingThankId] = useState<string | null>(null);

  // Config modal
  const [configModalOpen, setConfigModalOpen] = useState(false);
  const [configForm, setConfigForm] = useState<RegistryConfigInput>(EMPTY_CONFIG_FORM);

  // Load owner's events
  useEffect(() => {
    if (isDemoMode) {
      const loadDemoEvent = () => {
        const demo = getDemoState();
        setUserEvents([
          {
            id: demo.event.id,
            title: demo.event.title,
            slug: demo.event.slug,
            theme_config: demo.event.theme_config,
          },
        ]);
        setEventId(DEMO_EVENT_ID);
        setLoadingEvents(false);
      };
      loadDemoEvent();
      window.addEventListener(DEMO_RESET_EVENT, loadDemoEvent);
      return () => window.removeEventListener(DEMO_RESET_EVENT, loadDemoEvent);
    }

    if (!user) {
      setLoadingEvents(false);
      return;
    }

    if (isMockBackend) {
      const mockEvents: UserEventSummary[] = [
        { id: 'mock-event-id', title: 'Boda Ana & Luis', slug: 'boda-ana-y-luis', theme_config: { plan_tier: 'pro' } },
      ];
      setUserEvents(mockEvents);
      if (!eventId) setEventId(mockEvents[0].id);
      setLoadingEvents(false);
      return;
    }

    let active = true;
    (async () => {
      setLoadingEvents(true);
      const { data, error } = await supabase
        .from('events')
        .select('id, title, slug, theme_config')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (!active) return;

      if (error) {
        console.error('[GiftRegistry] error loading events:', error);
      }

      const owned = (data || []) as UserEventSummary[];
      setUserEvents(owned);

      const eligible = owned.filter(isProOrAbove);
      const stored = localStorage.getItem(`last_managed_event_id_${user.id}`);

      if (!eventId) {
        let next: string | undefined;
        if (stored && eligible.some((e) => e.id === stored)) next = stored;
        else if (eligible.length > 0) next = eligible[0].id;
        else if (stored && owned.some((e) => e.id === stored)) next = stored;
        else next = owned[0]?.id;

        if (next) {
          setEventId(next);
          navigate(`/dashboard/mesa-de-regalos/${next}`, { replace: true });
        }
      } else if (owned.length > 0 && !owned.some((e) => e.id === eventId)) {
        const next = eligible[0]?.id || owned[0]?.id;
        if (next) {
          setEventId(next);
          navigate(`/dashboard/mesa-de-regalos/${next}`, { replace: true });
        }
      }

      setLoadingEvents(false);
    })();

    return () => {
      active = false;
    };
  }, [user, isMockBackend, isDemoMode, eventId, navigate]);

  const activeEvent = useMemo(
    () => userEvents.find((e) => e.id === eventId) || null,
    [userEvents, eventId]
  );

  // Plan gating: strictly RPC-driven via useFeatureAccess (enabled from Pro+)
  const {
    hasFeature,
    currentPlan,
    isLoading: accessLoading,
  } = useFeatureAccess(
    isDemoMode ? undefined : eventId,
    isDemoMode || isMockBackend ? 'pro' : undefined
  );

  const canUseRegistry = hasFeature('gift_registry');
  const isLocked = Boolean(eventId) && !accessLoading && !canUseRegistry;

  const {
    loading: registryLoading,
    saving,
    error: registryError,
    registry,
    gifts,
    reservations,
    fetchLinkMetadata,
    addGift,
    updateGift,
    deleteGift,
    saveConfig,
    toggleThanked,
  } = useGiftRegistry(eventId, Boolean(eventId) && !accessLoading && canUseRegistry);

  const handleEventChange = (nextId: string) => {
    if (!nextId) return;
    setEventId(nextId);
    if (user) localStorage.setItem(`last_managed_event_id_${user.id}`, nextId);
    navigate(`/dashboard/mesa-de-regalos/${nextId}`);
  };

  // Reservations indexed by gift_id
  const reservationsByGift = useMemo(() => {
    const map = new Map<string, typeof reservations>();
    for (const r of reservations) {
      const list = map.get(r.gift_id) || [];
      list.push(r);
      map.set(r.gift_id, list);
    }
    return map;
  }, [reservations]);

  const giftById = useMemo(() => {
    const map = new Map<string, RegistryGift>();
    for (const g of gifts) map.set(g.id, g);
    return map;
  }, [gifts]);

  // Metrics
  const metrics = useMemo(() => {
    const activeGifts = gifts.filter((g) => g.is_active).length;
    const reservedCount = reservations.filter((r) => r.status === 'reserved').length;
    const purchasedCount = reservations.filter((r) => r.status === 'purchased').length;
    const totalReceived = reservations.length;
    const pendingThanks = reservations.filter((r) => !r.thanked).length;
    return { activeGifts, reservedCount, purchasedCount, totalReceived, pendingThanks };
  }, [gifts, reservations]);

  const filteredReservations = useMemo(() => {
    if (trackingFilter === 'pending') return reservations.filter((r) => !r.thanked);
    if (trackingFilter === 'thanked') return reservations.filter((r) => r.thanked);
    return reservations;
  }, [reservations, trackingFilter]);

  // Open add modal (with optional best-effort metadata lookup from pasted URL)
  const handleQuickAdd = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const rawUrl = quickLink.trim();
    setEditingGift(null);

    if (!rawUrl) {
      setGiftForm(EMPTY_GIFT_FORM);
      setGiftModalOpen(true);
      return;
    }

    setFetchingMeta(true);
    try {
      const meta = await fetchLinkMetadata(rawUrl);
      setGiftForm({
        title: meta.title || '',
        store_name: meta.store_name || '',
        store_url: rawUrl,
        image_url: meta.image_url || '',
        price_mxn: meta.price_mxn != null ? String(meta.price_mxn) : '',
        quantity: '1',
      });
      setGiftModalOpen(true);
    } finally {
      setFetchingMeta(false);
    }
  };

  const openEditGiftModal = (gift: RegistryGift) => {
    setEditingGift(gift);
    setGiftForm({
      title: gift.title,
      store_name: gift.store_name || '',
      store_url: gift.store_url || '',
      image_url: gift.image_url || '',
      price_mxn: gift.price_mxn != null ? String(gift.price_mxn) : '',
      quantity: String(gift.quantity || 1),
    });
    setGiftModalOpen(true);
  };

  const handleSubmitGift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!giftForm.title.trim()) {
      toast.error('Escribe el nombre del regalo');
      return;
    }

    const parsedPrice = giftForm.price_mxn.trim()
      ? Number(giftForm.price_mxn.replace(/[^0-9.]/g, ''))
      : null;
    if (parsedPrice != null && (!Number.isFinite(parsedPrice) || parsedPrice < 0)) {
      toast.error('Ingresa un precio válido en MXN');
      return;
    }

    const parsedQty = Math.max(1, parseInt(giftForm.quantity || '1', 10) || 1);

    const payload: GiftFormInput = {
      title: giftForm.title.trim(),
      store_name:
        giftForm.store_name.trim() ||
        (giftForm.store_url.trim() ? inferStoreFromUrl(giftForm.store_url) : null),
      store_url: giftForm.store_url.trim() || null,
      image_url: giftForm.image_url.trim() || null,
      price_mxn: parsedPrice,
      quantity: parsedQty,
    };

    try {
      if (editingGift) {
        await updateGift(editingGift.id, payload);
        toast.success('Regalo actualizado');
      } else {
        await addGift(payload);
        setQuickLink('');
        toast.success('Regalo agregado a tu mesa');
      }
      setGiftModalOpen(false);
    } catch (err: any) {
      toast.error(err?.message || 'No pudimos guardar el regalo');
    }
  };

  const handleDeleteGift = async (gift: RegistryGift) => {
    const resCount = reservationsByGift.get(gift.id)?.length || 0;
    const confirmMsg =
      resCount > 0
        ? `Este regalo ya tiene ${resCount} apartado(s). ¿Seguro que deseas eliminarlo?`
        : `¿Eliminar "${gift.title}" de tu mesa de regalos?`;
    if (!window.confirm(confirmMsg)) return;

    setDeletingGiftId(gift.id);
    try {
      await deleteGift(gift.id);
      toast.success('Regalo eliminado');
    } catch (err: any) {
      toast.error(err?.message || 'No pudimos eliminar el regalo');
    } finally {
      setDeletingGiftId(null);
    }
  };

  const openConfigModal = () => {
    setConfigForm({
      is_visible: registry?.is_visible ?? false,
      welcome_message: registry?.welcome_message ?? '',
      ship_to_name: registry?.ship_to_name ?? '',
      ship_street: registry?.ship_street ?? '',
      ship_colonia: registry?.ship_colonia ?? '',
      ship_zip: registry?.ship_zip ?? '',
      ship_city: registry?.ship_city ?? '',
      ship_state: registry?.ship_state ?? '',
      ship_references: registry?.ship_references ?? '',
    });
    setConfigModalOpen(true);
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await saveConfig(configForm);
      setConfigModalOpen(false);
      toast.success(
        configForm.is_visible
          ? 'Configuración guardada · Tu mesa ya es visible en la invitación'
          : 'Configuración guardada · Tu mesa sigue oculta'
      );
    } catch (err: any) {
      toast.error(err?.message || 'No pudimos guardar la configuración');
    }
  };

  const handleQuickToggleVisibility = async () => {
    const nextVisible = !(registry?.is_visible ?? false);
    try {
      await saveConfig({
        is_visible: nextVisible,
        welcome_message: registry?.welcome_message ?? null,
        ship_to_name: registry?.ship_to_name ?? null,
        ship_street: registry?.ship_street ?? null,
        ship_colonia: registry?.ship_colonia ?? null,
        ship_zip: registry?.ship_zip ?? null,
        ship_city: registry?.ship_city ?? null,
        ship_state: registry?.ship_state ?? null,
        ship_references: registry?.ship_references ?? null,
      });
      toast.success(
        nextVisible
          ? 'Mesa de regalos visible en tu invitación'
          : 'Mesa de regalos oculta (tu invitación y RSVP siguen activos)'
      );
    } catch (err: any) {
      toast.error(err?.message || 'No pudimos cambiar la visibilidad');
    }
  };

  const handleToggleThanked = async (reservationId: string, nextThanked: boolean) => {
    setTogglingThankId(reservationId);
    try {
      await toggleThanked(reservationId, nextThanked);
      toast.success(nextThanked ? 'Marcado como agradecido' : 'Movido a por agradecer');
    } catch (err: any) {
      toast.error(err?.message || 'No pudimos actualizar el agradecimiento');
    } finally {
      setTogglingThankId(null);
    }
  };

  // Loading state while fetching events
  if (loadingEvents) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-slate-400 gap-3">
        <Loader2 className="h-7 w-7 animate-spin text-[#DF3B94]" />
        <p className="text-sm font-medium">Cargando tus eventos…</p>
      </div>
    );
  }

  // No events yet
  if (!eventId || userEvents.length === 0) {
    return (
      <div className="rounded-[2.5rem] border border-slate-200 bg-white p-10 sm:p-14 text-center shadow-xs">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#fdf2f8] text-[#DF3B94]">
          <Gift className="h-8 w-8" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-[#222B38]">
          Crea tu primera invitación
        </h1>
        <p className="mx-auto mt-3 max-w-md text-slate-600 text-sm sm:text-base">
          Una vez que tengas un evento en plan Pro o superior, podrás armar tu Mesa de Regalos con productos de cualquier tienda y evitar regalos duplicados.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/dashboard/new"
            className="inline-flex items-center gap-2 rounded-2xl bg-[#DF3B94] hover:bg-[#C2287B] px-7 py-3.5 text-xs uppercase font-bold tracking-wider text-white shadow-lg shadow-[#DF3B94]/25 no-underline transition-all"
          >
            <Plus className="h-4 w-4" /> Crear invitación
          </Link>
          <Link
            to="/planes"
            className="inline-flex items-center gap-2 rounded-2xl bg-slate-100 hover:bg-slate-200 px-6 py-3.5 text-xs uppercase font-bold tracking-wider text-slate-700 no-underline transition-all"
          >
            <Crown className="h-4 w-4 text-amber-500" /> Ver planes
          </Link>
        </div>
      </div>
    );
  }

  const isVisible = Boolean(registry?.is_visible);
  const hasAddress = Boolean(registry?.ship_street?.trim() || registry?.ship_city?.trim());

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header + Event Selector */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-[#222B38] tracking-tight">
              Mesa de regalos
            </h1>
            {!isLocked && !accessLoading && (
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold ${
                  isVisible
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-amber-50 text-amber-700 border border-amber-200'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${isVisible ? 'bg-emerald-500' : 'bg-amber-500'}`}
                />
                {isVisible ? 'Visible en tu invitación' : 'Oculta (modo borrador)'}
              </span>
            )}
          </div>
          <p className="text-sm text-slate-500">
            Agrega regalos de cualquier tienda, evita duplicados y lleva el control de agradecimientos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {userEvents.length > 1 && (
            <select
              value={eventId}
              onChange={(e) => handleEventChange(e.target.value)}
              aria-label="Seleccionar evento"
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-[#222B38] shadow-2xs focus:border-[#DF3B94] focus:outline-none max-w-[220px]"
            >
              {userEvents.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.title}
                </option>
              ))}
            </select>
          )}

          {!isLocked && !accessLoading && (
            <>
              <button
                type="button"
                onClick={handleQuickToggleVisibility}
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white hover:border-[#DF3B94] px-3.5 py-2.5 text-xs font-bold text-slate-700 hover:text-[#DF3B94] transition-colors cursor-pointer disabled:opacity-50"
                title={isVisible ? 'Ocultar mesa en la invitación' : 'Hacer visible la mesa en la invitación'}
              >
                {isVisible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                <span>{isVisible ? 'Ocultar' : 'Mostrar en invitación'}</span>
              </button>

              {activeEvent?.slug && (
                <a
                  href={`/i/${activeEvent.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white hover:border-slate-300 px-3.5 py-2.5 text-xs font-bold text-slate-700 no-underline transition-colors"
                >
                  <ExternalLink className="h-4 w-4" />
                  <span className="hidden sm:inline">Ver invitación</span>
                </a>
              )}

              <button
                type="button"
                onClick={openConfigModal}
                className="inline-flex items-center gap-2 rounded-xl bg-[#222B38] hover:bg-slate-800 px-4 py-2.5 text-xs font-bold text-white transition-colors cursor-pointer"
              >
                <Settings className="h-4 w-4" />
                <span>Configuración</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Plan Gating — Locked state for Clásico */}
      {accessLoading ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-12 flex flex-col items-center justify-center gap-3 text-slate-400">
          <Loader2 className="h-6 w-6 animate-spin text-[#DF3B94]" />
          <p className="text-sm">Verificando acceso del plan…</p>
        </div>
      ) : isLocked ? (
        <div className="rounded-[2.5rem] border border-slate-200 bg-white p-8 sm:p-12 shadow-xs">
          <div className="max-w-2xl mx-auto text-center space-y-6">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#fdf2f8] to-amber-50 border border-[#fbcfe8] text-[#DF3B94]">
              <Gift className="h-8 w-8" />
            </div>

            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#F5B837]">
                <Crown className="h-3.5 w-3.5" /> Disponible desde Plan Pro
              </span>
              <h2 className="text-2xl sm:text-3xl font-display font-extrabold text-[#222B38]">
                Activa tu Mesa de Regalos inteligente
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Tu evento <strong>{activeEvent?.title}</strong> está actualmente en plan{' '}
                <strong>{currentPlan?.name || 'Clásica'}</strong>. Sube a <strong>Plan Pro</strong> o superior para armar tu mesa con links de cualquier tienda, evitar regalos duplicados, proteger tu dirección de envío y llevar control de agradecimientos.
              </p>
            </div>

            <div className="grid sm:grid-cols-3 gap-3 text-left pt-2">
              <div className="rounded-2xl bg-[#F8F9FA] border border-slate-100 p-4 space-y-1">
                <Link2 className="h-4 w-4 text-[#DF3B94]" />
                <p className="text-xs font-bold text-[#222B38]">Cualquier tienda</p>
                <p className="text-xs text-slate-500">Liverpool, Amazon, Mercado Libre, IKEA, Palacio o manual.</p>
              </div>
              <div className="rounded-2xl bg-[#F8F9FA] border border-slate-100 p-4 space-y-1">
                <Lock className="h-4 w-4 text-[#DF3B94]" />
                <p className="text-xs font-bold text-[#222B38]">Dirección privada</p>
                <p className="text-xs text-slate-500">Solo se muestra al invitado que ya apartó su regalo.</p>
              </div>
              <div className="rounded-2xl bg-[#F8F9FA] border border-slate-100 p-4 space-y-1">
                <HeartHandshake className="h-4 w-4 text-[#DF3B94]" />
                <p className="text-xs font-bold text-[#222B38]">Agradecimientos</p>
                <p className="text-xs text-slate-500">Registra quién apartó o compró y marca a quién ya agradeciste.</p>
              </div>
            </div>

            <div className="pt-2">
              <Link
                to={`/planes?id=${eventId}`}
                className="inline-flex items-center gap-2 rounded-2xl bg-[#DF3B94] hover:bg-[#C2287B] px-8 py-4 text-xs uppercase font-bold tracking-wider text-white shadow-xl shadow-[#DF3B94]/25 no-underline transition-all"
              >
                <Crown className="h-4 w-4" /> Mejorar a Plan Pro
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <>
          {registryError && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {registryError}
            </div>
          )}

          {/* Setup reminder banner if table is hidden or address missing */}
          {!registryLoading && (!isVisible || !hasAddress) && (
            <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start sm:items-center gap-3 text-xs sm:text-sm text-slate-600">
                <div className="h-9 w-9 rounded-xl bg-[#fdf2f8] text-[#DF3B94] flex items-center justify-center shrink-0">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  {!isVisible ? (
                    <p>
                      <strong className="text-[#222B38]">Tu mesa está oculta</strong> mientras la armas. Cuando esté lista, actívala para que aparezca en tu invitación.
                    </p>
                  ) : (
                    <p>
                      <strong className="text-[#222B38]">Agrega tu dirección de entrega privada</strong> para que quienes aparten un regalo físico sepan a dónde enviarlo.
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={openConfigModal}
                className="shrink-0 rounded-xl bg-[#fdf2f8] hover:bg-[#fce7f3] text-[#C2287B] px-4 py-2 text-xs font-bold transition-colors cursor-pointer"
              >
                Configurar mesa
              </button>
            </div>
          )}

          {/* Tabs Navigation */}
          <div className="flex items-center gap-1.5 bg-white p-1.5 rounded-2xl border border-slate-200 w-full sm:w-fit overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab('productos')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                activeTab === 'productos'
                  ? 'bg-[#222B38] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[#222B38] hover:bg-slate-50'
              }`}
            >
              <ShoppingBag className="h-4 w-4" />
              <span>Productos</span>
              <span
                className={`px-1.5 py-0.5 rounded-md text-[10px] ${
                  activeTab === 'productos' ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {metrics.activeGifts}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('fondos')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                activeTab === 'fondos'
                  ? 'bg-[#222B38] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[#222B38] hover:bg-slate-50'
              }`}
            >
              <Wallet className="h-4 w-4" />
              <span>Fondos en efectivo</span>
              <span className="px-1.5 py-0.5 rounded-md text-[10px] bg-amber-100 text-amber-800">
                Pronto
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('seguimiento')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                activeTab === 'seguimiento'
                  ? 'bg-[#222B38] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[#222B38] hover:bg-slate-50'
              }`}
            >
              <HeartHandshake className="h-4 w-4" />
              <span>Seguimiento</span>
              {metrics.pendingThanks > 0 && (
                <span className="px-1.5 py-0.5 rounded-md text-[10px] bg-[#DF3B94] text-white">
                  {metrics.pendingThanks}
                </span>
              )}
            </button>
          </div>

          {registryLoading ? (
            <div className="rounded-3xl border border-slate-200 bg-white p-14 flex flex-col items-center justify-center gap-3 text-slate-400">
              <Loader2 className="h-6 w-6 animate-spin text-[#DF3B94]" />
              <p className="text-sm">Cargando tu mesa de regalos…</p>
            </div>
          ) : (
            <>
              {/* ── TAB 1: PRODUCTOS ─────────────────────────────────────── */}
              {activeTab === 'productos' && (
                <div className="space-y-6">
                  {/* Metrics */}
                  <div className="grid grid-cols-3 gap-3 sm:gap-4">
                    <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Regalos activos
                      </p>
                      <p className="mt-1 text-2xl sm:text-3xl font-display font-extrabold text-[#222B38]">
                        {metrics.activeGifts}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Apartados
                      </p>
                      <p className="mt-1 text-2xl sm:text-3xl font-display font-extrabold text-[#DF3B94]">
                        {metrics.reservedCount}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Comprados
                      </p>
                      <p className="mt-1 text-2xl sm:text-3xl font-display font-extrabold text-emerald-600">
                        {metrics.purchasedCount}
                      </p>
                    </div>
                  </div>

                  {/* Quick Paste-a-Link Bar */}
                  <form
                    onSubmit={handleQuickAdd}
                    className="rounded-3xl bg-white border border-slate-200 p-4 sm:p-5 shadow-2xs"
                  >
                    <label
                      htmlFor="quick-gift-link"
                      className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5"
                    >
                      Pega cualquier enlace de tienda (Liverpool, Amazon MX, Mercado Libre, Palacio, IKEA…)
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <div className="relative flex-1">
                        <Link2 className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          id="quick-gift-link"
                          type="text"
                          value={quickLink}
                          onChange={(e) => setQuickLink(e.target.value)}
                          placeholder="Pega un enlace de la tienda o déjalo vacío para agregarlo a mano…"
                          className="w-full rounded-xl border border-slate-200 bg-[#F8F9FA] focus:bg-white pl-10 pr-4 py-3 text-sm text-[#222B38] placeholder:text-slate-400 focus:border-[#DF3B94] focus:outline-none transition-colors"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={fetchingMeta}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#DF3B94] hover:bg-[#C2287B] text-white px-6 py-3 text-xs font-bold uppercase tracking-wider shadow-md shadow-[#DF3B94]/20 transition-all cursor-pointer disabled:opacity-60 shrink-0"
                      >
                        {fetchingMeta ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>Leyendo enlace…</span>
                          </>
                        ) : (
                          <>
                            <Plus className="h-4 w-4" />
                            <span>Agregar</span>
                          </>
                        )}
                      </button>
                    </div>
                  </form>

                  {/* Gift List */}
                  {gifts.length === 0 ? (
                    <div className="rounded-3xl border border-dashed border-slate-300 bg-white/70 p-10 sm:p-14 text-center space-y-3">
                      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#fdf2f8] text-[#DF3B94]">
                        <Gift className="h-7 w-7" />
                      </div>
                      <h3 className="text-lg font-bold text-[#222B38]">Tu mesa todavía no tiene regalos</h3>
                      <p className="text-sm text-slate-500 max-w-md mx-auto">
                        Pega arriba el enlace de cualquier producto de tu tienda favorita o agrega uno manualmente. Tus invitados podrán apartarlo para evitar duplicados.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingGift(null);
                          setGiftForm(EMPTY_GIFT_FORM);
                          setGiftModalOpen(true);
                        }}
                        className="mt-2 inline-flex items-center gap-2 rounded-xl bg-[#222B38] hover:bg-slate-800 text-white px-5 py-2.5 text-xs font-bold uppercase tracking-wider cursor-pointer"
                      >
                        <Plus className="h-4 w-4" /> Agregar primer regalo
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                      {gifts.map((gift) => {
                        const giftRes = reservationsByGift.get(gift.id) || [];
                        const reservedQty = giftRes.length;
                        const purchasedQty = giftRes.filter((r) => r.status === 'purchased').length;
                        const remaining = Math.max((gift.quantity || 1) - reservedQty, 0);
                        const priceText = formatMxn(gift.price_mxn);

                        let statusBadge = {
                          label: gift.quantity > 1 ? `${remaining} de ${gift.quantity} disponibles` : 'Disponible',
                          cls: 'bg-slate-100 text-slate-700',
                        };
                        if (remaining === 0) {
                          statusBadge =
                            purchasedQty >= gift.quantity
                              ? { label: 'Comprado', cls: 'bg-emerald-100 text-emerald-800' }
                              : { label: 'Apartado', cls: 'bg-[#fdf2f8] text-[#C2287B]' };
                        } else if (reservedQty > 0) {
                          statusBadge = {
                            label: `${reservedQty}/${gift.quantity} apartado`,
                            cls: 'bg-amber-100 text-amber-800',
                          };
                        }

                        return (
                          <article
                            key={gift.id}
                            className="rounded-3xl bg-white border border-slate-200 overflow-hidden flex flex-col shadow-2xs hover:shadow-md transition-shadow"
                          >
                            {/* Image */}
                            <div className="relative h-44 bg-slate-100 flex items-center justify-center overflow-hidden">
                              {gift.image_url ? (
                                <img
                                  src={gift.image_url}
                                  alt={gift.title}
                                  loading="lazy"
                                  className="h-full w-full object-cover"
                                  onError={(e) => {
                                    (e.currentTarget as HTMLImageElement).style.display = 'none';
                                  }}
                                />
                              ) : (
                                <Gift className="h-10 w-10 text-slate-300" />
                              )}

                              <span
                                className={`absolute top-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-bold shadow-xs ${statusBadge.cls}`}
                              >
                                {statusBadge.label}
                              </span>

                              {gift.store_name && (
                                <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-900/75 text-white backdrop-blur-xs">
                                  {gift.store_name}
                                </span>
                              )}
                            </div>

                            {/* Body */}
                            <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                              <div className="space-y-1.5">
                                <h3 className="font-bold text-[#222B38] text-sm leading-snug line-clamp-2">
                                  {gift.title}
                                </h3>
                                {priceText && (
                                  <p className="text-base font-display font-extrabold text-[#222B38]">
                                    {priceText}
                                  </p>
                                )}
                                {giftRes.length > 0 && (
                                  <p className="text-xs text-slate-500">
                                    Por:{' '}
                                    <span className="font-semibold text-slate-700">
                                      {giftRes.map((r) => r.guest_name).join(', ')}
                                    </span>
                                  </p>
                                )}
                              </div>

                              {/* Actions */}
                              <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
                                {gift.store_url ? (
                                  <a
                                    href={gift.store_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#DF3B94] hover:underline no-underline"
                                  >
                                    <span>Ver en tienda</span>
                                    <ExternalLink className="h-3.5 w-3.5" />
                                  </a>
                                ) : (
                                  <span className="text-xs text-slate-400">Sin enlace externo</span>
                                )}

                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => openEditGiftModal(gift)}
                                    aria-label="Editar regalo"
                                    className="p-2 rounded-lg text-slate-500 hover:text-[#222B38] hover:bg-slate-100 transition-colors cursor-pointer"
                                  >
                                    <Pencil className="h-4 w-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteGift(gift)}
                                    disabled={deletingGiftId === gift.id}
                                    aria-label="Eliminar regalo"
                                    className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer disabled:opacity-40"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* ── TAB 2: FONDOS EN EFECTIVO (Fase 2 — Disponible pronto) ── */}
              {activeTab === 'fondos' && (
                <div className="rounded-3xl border border-slate-200 bg-white p-10 sm:p-14 text-center space-y-4">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 border border-amber-200">
                    <Wallet className="h-8 w-8" />
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-800">
                    Disponible pronto
                  </span>
                  <h2 className="text-xl sm:text-2xl font-display font-extrabold text-[#222B38]">
                    Fondos en efectivo para tu luna de miel o nuevo hogar
                  </h2>
                  <p className="text-sm text-slate-600 max-w-lg mx-auto leading-relaxed">
                    Muy pronto podrás crear metas en efectivo y recibir aportaciones con tarjeta directamente en tu cuenta bancaria, con seguimiento automático de agradecimientos. Mientras tanto, ya puedes armar tu lista de productos en la pestaña <strong>Productos</strong>.
                  </p>
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => setActiveTab('productos')}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#222B38] hover:bg-slate-800 text-white px-5 py-2.5 text-xs font-bold uppercase tracking-wider cursor-pointer"
                    >
                      <ShoppingBag className="h-4 w-4" /> Ir a Productos
                    </button>
                  </div>
                </div>
              )}

              {/* ── TAB 3: SEGUIMIENTO Y AGRADECIMIENTOS ─────────────────── */}
              {activeTab === 'seguimiento' && (
                <div className="space-y-6">
                  {/* Metrics */}
                  <div className="grid grid-cols-3 gap-3 sm:gap-4">
                    <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Regalos recibidos
                      </p>
                      <p className="mt-1 text-2xl sm:text-3xl font-display font-extrabold text-[#222B38]">
                        {metrics.totalReceived}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Apartados
                      </p>
                      <p className="mt-1 text-2xl sm:text-3xl font-display font-extrabold text-[#DF3B94]">
                        {metrics.reservedCount}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Por agradecer
                      </p>
                      <p className="mt-1 text-2xl sm:text-3xl font-display font-extrabold text-amber-600">
                        {metrics.pendingThanks}
                      </p>
                    </div>
                  </div>

                  {/* Filter pills */}
                  <div className="flex flex-wrap items-center gap-2">
                    {(
                      [
                        { id: 'all', label: `Todos (${reservations.length})` },
                        { id: 'pending', label: `Por agradecer (${metrics.pendingThanks})` },
                        {
                          id: 'thanked',
                          label: `Agradecidos (${reservations.length - metrics.pendingThanks})`,
                        },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setTrackingFilter(f.id)}
                        className={`px-4 py-2 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                          trackingFilter === f.id
                            ? 'bg-[#DF3B94] text-white'
                            : 'bg-white border border-slate-200 text-slate-600 hover:border-slate-300'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  {filteredReservations.length === 0 ? (
                    <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center space-y-2">
                      <HeartHandshake className="h-8 w-8 text-slate-300 mx-auto" />
                      <p className="text-sm font-bold text-[#222B38]">
                        {reservations.length === 0
                          ? 'Aún no hay regalos apartados'
                          : 'No hay regalos en este filtro'}
                      </p>
                      <p className="text-xs text-slate-500">
                        {reservations.length === 0
                          ? 'Cuando tus invitados aparten o compren un regalo desde tu invitación, aparecerán aquí para llevar el control de agradecimientos.'
                          : 'Prueba seleccionando otro filtro arriba.'}
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-3xl border border-slate-200 bg-white overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] uppercase tracking-wider text-slate-500">
                              <th className="py-3.5 px-5 font-bold">Regalo</th>
                              <th className="py-3.5 px-4 font-bold">Invitado</th>
                              <th className="py-3.5 px-4 font-bold">Estado</th>
                              <th className="py-3.5 px-4 font-bold">Fecha</th>
                              <th className="py-3.5 px-5 font-bold text-right">Agradecimiento</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 text-sm">
                            {filteredReservations.map((res) => {
                              const gift = giftById.get(res.gift_id);
                              const busy = togglingThankId === res.id;
                              return (
                                <tr key={res.id} className="hover:bg-slate-50/60 transition-colors">
                                  <td className="py-4 px-5">
                                    <p className="font-bold text-[#222B38]">
                                      {gift?.title || 'Regalo'}
                                    </p>
                                    {(gift?.store_name || gift?.price_mxn != null) && (
                                      <p className="text-xs text-slate-500">
                                        {[gift?.store_name, formatMxn(gift?.price_mxn)]
                                          .filter(Boolean)
                                          .join(' · ')}
                                      </p>
                                    )}
                                  </td>
                                  <td className="py-4 px-4">
                                    <p className="font-semibold text-slate-800">{res.guest_name}</p>
                                    {res.guest_contact && (
                                      <p className="text-xs text-slate-500">{res.guest_contact}</p>
                                    )}
                                  </td>
                                  <td className="py-4 px-4">
                                    <span
                                      className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold ${
                                        res.status === 'purchased'
                                          ? 'bg-emerald-100 text-emerald-800'
                                          : 'bg-[#fdf2f8] text-[#C2287B]'
                                      }`}
                                    >
                                      {res.status === 'purchased' ? 'Comprado' : 'Apartado'}
                                    </span>
                                  </td>
                                  <td className="py-4 px-4 text-xs text-slate-500 whitespace-nowrap">
                                    {formatDateShort(res.created_at)}
                                  </td>
                                  <td className="py-4 px-5 text-right whitespace-nowrap">
                                    {res.thanked ? (
                                      <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() => handleToggleThanked(res.id, false)}
                                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3 py-1.5 text-xs font-bold text-emerald-700 transition-colors cursor-pointer disabled:opacity-50"
                                        title="Clic para desmarcar"
                                      >
                                        <CheckCircle2 className="h-3.5 w-3.5" />
                                        <span>Agradecido</span>
                                      </button>
                                    ) : (
                                      <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() => handleToggleThanked(res.id, true)}
                                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#222B38] hover:bg-[#DF3B94] px-3.5 py-1.5 text-xs font-bold text-white transition-colors cursor-pointer disabled:opacity-50"
                                      >
                                        {busy ? (
                                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                        ) : (
                                          <Check className="h-3.5 w-3.5" />
                                        )}
                                        <span>Marcar como agradecido</span>
                                      </button>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </>
      )}

      {/* ── MODAL: AGREGAR / EDITAR REGALO ───────────────────────────────── */}
      {giftModalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editingGift ? 'Editar regalo' : 'Agregar regalo'}
        >
          <div className="bg-white rounded-3xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-100 p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-display font-extrabold text-[#222B38]">
                {editingGift ? 'Editar regalo' : 'Agregar regalo'}
              </h2>
              <button
                type="button"
                onClick={() => setGiftModalOpen(false)}
                aria-label="Cerrar"
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitGift} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Enlace de la tienda (opcional)
                </label>
                <input
                  type="text"
                  value={giftForm.store_url}
                  onChange={(e) => {
                    const url = e.target.value;
                    setGiftForm((prev) => ({
                      ...prev,
                      store_url: url,
                      store_name: prev.store_name || inferStoreFromUrl(url) || '',
                    }));
                  }}
                  placeholder="https://www.liverpool.com.mx/..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#222B38] focus:border-[#DF3B94] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Nombre del regalo *
                </label>
                <input
                  type="text"
                  required
                  maxLength={140}
                  value={giftForm.title}
                  onChange={(e) => setGiftForm((prev) => ({ ...prev, title: e.target.value }))}
                  placeholder="Ej. Cafetera Nespresso Vertuo"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#222B38] focus:border-[#DF3B94] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Tienda (opcional)
                  </label>
                  <input
                    type="text"
                    maxLength={60}
                    value={giftForm.store_name}
                    onChange={(e) => setGiftForm((prev) => ({ ...prev, store_name: e.target.value }))}
                    placeholder="Liverpool"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#222B38] focus:border-[#DF3B94] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Precio MXN (opcional)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={giftForm.price_mxn}
                    onChange={(e) => setGiftForm((prev) => ({ ...prev, price_mxn: e.target.value }))}
                    placeholder="3499"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#222B38] focus:border-[#DF3B94] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Cantidad
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="99"
                    value={giftForm.quantity}
                    onChange={(e) => setGiftForm((prev) => ({ ...prev, quantity: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#222B38] focus:border-[#DF3B94] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  URL de imagen (opcional)
                </label>
                <input
                  type="text"
                  value={giftForm.image_url}
                  onChange={(e) => setGiftForm((prev) => ({ ...prev, image_url: e.target.value }))}
                  placeholder="https://..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#222B38] focus:border-[#DF3B94] focus:outline-none"
                />
                {giftForm.image_url.trim() && (
                  <div className="mt-2 h-24 w-24 rounded-xl border border-slate-200 overflow-hidden bg-slate-50">
                    <img
                      src={giftForm.image_url}
                      alt="Vista previa"
                      className="h-full w-full object-cover"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).style.display = 'none';
                      }}
                    />
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setGiftModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#DF3B94] hover:bg-[#C2287B] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-md shadow-[#DF3B94]/20 cursor-pointer disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{editingGift ? 'Guardar cambios' : 'Agregar regalo'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL: CONFIGURACIÓN DE MESA Y DIRECCIÓN PRIVADA ─────────────── */}
      {configModalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Configuración de Mesa de Regalos"
        >
          <div className="bg-white rounded-3xl w-full max-w-xl max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-100 p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-display font-extrabold text-[#222B38]">
                Configuración de Mesa de Regalos
              </h2>
              <button
                type="button"
                onClick={() => setConfigModalOpen(false)}
                aria-label="Cerrar"
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveConfig} className="space-y-5">
              {/* Toggle Mesa Visible */}
              <div className="rounded-2xl border border-slate-200 bg-[#F8F9FA] p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-bold text-[#222B38]">Mesa visible en la invitación</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Ocúltala mientras agregas regalos sin afectar tu sitio ni el RSVP.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={configForm.is_visible}
                  onClick={() =>
                    setConfigForm((prev) => ({ ...prev, is_visible: !prev.is_visible }))
                  }
                  className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                    configForm.is_visible ? 'bg-emerald-500' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                      configForm.is_visible ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {/* Mensaje de bienvenida */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-700">
                    Mensaje de bienvenida de la pareja
                  </label>
                  <span className="text-[11px] text-slate-400">
                    {(configForm.welcome_message || '').length}/300
                  </span>
                </div>
                <textarea
                  rows={3}
                  maxLength={300}
                  value={configForm.welcome_message || ''}
                  onChange={(e) =>
                    setConfigForm((prev) => ({
                      ...prev,
                      welcome_message: e.target.value.slice(0, 300),
                    }))
                  }
                  placeholder="Tu presencia es nuestro mejor regalo, pero si deseas hacernos un detalle, aquí reunimos algunas ideas para nuestro nuevo hogar."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#222B38] focus:border-[#DF3B94] focus:outline-none resize-none"
                />
              </div>

              {/* Dirección de entrega (privada) */}
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div className="flex items-start gap-2.5 rounded-2xl bg-slate-50 border border-slate-200 p-3.5">
                  <MapPin className="h-4 w-4 text-[#DF3B94] shrink-0 mt-0.5" />
                  <div className="text-xs text-slate-600">
                    <p className="font-bold text-[#222B38]">Dirección de entrega privada</p>
                    <p>
                      Nunca aparece públicamente en tu invitación. Solo se muestra al invitado después de apartar un regalo físico.
                    </p>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nombre de quien recibe
                  </label>
                  <input
                    type="text"
                    value={configForm.ship_to_name || ''}
                    onChange={(e) =>
                      setConfigForm((prev) => ({ ...prev, ship_to_name: e.target.value }))
                    }
                    placeholder="Ej. Ana López y Carlos Pérez"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#222B38] focus:border-[#DF3B94] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Calle y número
                  </label>
                  <input
                    type="text"
                    value={configForm.ship_street || ''}
                    onChange={(e) =>
                      setConfigForm((prev) => ({ ...prev, ship_street: e.target.value }))
                    }
                    placeholder="Av. Paseo del Moral 420, Int. 3B"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#222B38] focus:border-[#DF3B94] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Colonia</label>
                    <input
                      type="text"
                      value={configForm.ship_colonia || ''}
                      onChange={(e) =>
                        setConfigForm((prev) => ({ ...prev, ship_colonia: e.target.value }))
                      }
                      placeholder="Jardines del Moral"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#222B38] focus:border-[#DF3B94] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Código postal
                    </label>
                    <input
                      type="text"
                      maxLength={10}
                      value={configForm.ship_zip || ''}
                      onChange={(e) =>
                        setConfigForm((prev) => ({ ...prev, ship_zip: e.target.value }))
                      }
                      placeholder="37160"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#222B38] focus:border-[#DF3B94] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Ciudad</label>
                    <input
                      type="text"
                      value={configForm.ship_city || ''}
                      onChange={(e) =>
                        setConfigForm((prev) => ({ ...prev, ship_city: e.target.value }))
                      }
                      placeholder="León"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#222B38] focus:border-[#DF3B94] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Estado</label>
                    <input
                      type="text"
                      value={configForm.ship_state || ''}
                      onChange={(e) =>
                        setConfigForm((prev) => ({ ...prev, ship_state: e.target.value }))
                      }
                      placeholder="Guanajuato"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#222B38] focus:border-[#DF3B94] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Referencias (opcional)
                  </label>
                  <input
                    type="text"
                    value={configForm.ship_references || ''}
                    onChange={(e) =>
                      setConfigForm((prev) => ({ ...prev, ship_references: e.target.value }))
                    }
                    placeholder="Dejar en caseta de vigilancia con el portero"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#222B38] focus:border-[#DF3B94] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setConfigModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#DF3B94] hover:bg-[#C2287B] px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-md shadow-[#DF3B94]/20 cursor-pointer disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Guardar</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default GiftRegistryPage;
