import React, { useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Gift,
  Loader2,
  Lock,
  MapPin,
  X,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import type {
  PublicRegistryGift,
  PublicRegistryPayload,
  RegistryReservationStatus,
  ReserveGiftResponse,
  ShippingAddress,
} from '../../types/database.types';

interface PublicGiftRegistrySectionProps {
  data: PublicRegistryPayload;
  defaultGuestName?: string | null;
  guestToken?: string | null;
  isPreviewMode?: boolean;
  sectionStyle?: React.CSSProperties;
  onRefresh: () => Promise<void> | void;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const formatMxn = (amount?: number | null) => {
  if (amount == null || !Number.isFinite(Number(amount))) return null;
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    maximumFractionDigits: 0,
  }).format(Number(amount));
};

const storageKeyForGift = (giftId: string) => `invitto_gift_reservation_${giftId}`;

function readSavedReservationToken(giftId: string): string | null {
  try {
    const raw = localStorage.getItem(storageKeyForGift(giftId));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return typeof parsed?.token === 'string' && parsed.token ? parsed.token : null;
  } catch {
    return null;
  }
}

function saveReservationToken(giftId: string, token: string, guestName: string) {
  try {
    localStorage.setItem(
      storageKeyForGift(giftId),
      JSON.stringify({ token, guestName, savedAt: Date.now() })
    );
  } catch {
    // ignore storage errors
  }
}

function formatShippingText(addr: ShippingAddress): string {
  const parts = [
    addr.ship_to_name ? `Recibe: ${addr.ship_to_name}` : null,
    addr.ship_street,
    addr.ship_colonia ? `Col. ${addr.ship_colonia}` : null,
    [addr.ship_zip ? `C.P. ${addr.ship_zip}` : null, addr.ship_city, addr.ship_state]
      .filter(Boolean)
      .join(', '),
    addr.ship_references ? `Referencias: ${addr.ship_references}` : null,
  ].filter(Boolean);
  return parts.join('\n');
}

const PublicGiftRegistrySection: React.FC<PublicGiftRegistrySectionProps> = ({
  data,
  defaultGuestName,
  guestToken,
  isPreviewMode = false,
  sectionStyle,
  onRefresh,
}) => {
  const [selectedGift, setSelectedGift] = useState<PublicRegistryGift | null>(null);
  const [guestName, setGuestName] = useState(defaultGuestName || '');
  const [guestContact, setGuestContact] = useState('');
  const [reserveStatus, setReserveStatus] = useState<RegistryReservationStatus>('reserved');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Confirmed reservation + shipping address view
  const [confirmedGift, setConfirmedGift] = useState<{
    giftTitle: string;
    storeUrl: string | null;
    guestName: string;
    status: RegistryReservationStatus;
  } | null>(null);
  const [shippingAddress, setShippingAddress] = useState<ShippingAddress | null>(null);
  const [loadingAddress, setLoadingAddress] = useState(false);
  const [copiedAddress, setCopiedAddress] = useState(false);

  const openReserveModal = (gift: PublicRegistryGift) => {
    setSelectedGift(gift);
    setGuestName(defaultGuestName || '');
    setGuestContact('');
    setReserveStatus('reserved');
    setSubmitError(null);
    setConfirmedGift(null);
    setShippingAddress(null);
    setCopiedAddress(false);
  };

  const closeModal = () => {
    setSelectedGift(null);
    setConfirmedGift(null);
    setShippingAddress(null);
    setSubmitError(null);
  };

  const loadShippingAddress = async (giftId: string, token: string) => {
    setLoadingAddress(true);
    try {
      const { data: addrData, error: addrErr } = await supabase.rpc('get_shipping_address', {
        p_gift_id: giftId,
        p_reservation_token: token,
      });
      if (!addrErr && addrData && typeof addrData === 'object') {
        setShippingAddress(addrData as ShippingAddress);
      }
    } catch {
      // ignore non-fatal address lookup error
    } finally {
      setLoadingAddress(false);
    }
  };

  const handleViewMyShippingAddress = async (gift: PublicRegistryGift) => {
    const token = readSavedReservationToken(gift.id);
    if (!token) return;
    setSelectedGift(gift);
    setSubmitError(null);
    setCopiedAddress(false);
    setShippingAddress(null);
    setConfirmedGift({
      giftTitle: gift.title,
      storeUrl: gift.store_url,
      guestName: defaultGuestName || 'Invitado',
      status: gift.purchased_count > 0 ? 'purchased' : 'reserved',
    });
    await loadShippingAddress(gift.id, token);
  };

  const handleSubmitReservation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGift) return;

    const cleanName = guestName.trim();
    if (!cleanName) {
      setSubmitError('Por favor escribe tu nombre para apartar el regalo.');
      return;
    }

    if (isPreviewMode) {
      setSubmitError('Vista previa — el apartado real no se guarda desde el modo vista previa.');
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    try {
      const validUuidToken =
        guestToken && UUID_REGEX.test(guestToken) ? guestToken : null;

      const { data: rpcData, error: rpcErr } = await supabase.rpc('reserve_gift', {
        p_gift_id: selectedGift.id,
        p_guest_name: cleanName,
        p_status: reserveStatus,
        p_guest_contact: guestContact.trim() || null,
        p_guest_token: validUuidToken,
      });

      if (rpcErr) {
        const msg = (rpcErr.message || '').toLowerCase();
        if (msg.includes('gift_already_reserved')) {
          setSubmitError(
            'Este regalo acaba de ser apartado por otro invitado. Por favor elige otro de la lista.'
          );
          await onRefresh();
          return;
        }
        setSubmitError(
          'No pudimos apartar tu regalo en este momento. Intenta de nuevo o contacta a los anfitriones.'
        );
        return;
      }

      const res = rpcData as ReserveGiftResponse | null;
      // Strict persistence check: never show false success without a real reservation id + token
      if (!res || res.success !== true || !res.reservation_id || !res.reservation_token) {
        setSubmitError(
          'No pudimos confirmar el guardado de tu apartado. Intenta de nuevo en unos segundos.'
        );
        return;
      }

      saveReservationToken(selectedGift.id, res.reservation_token, res.guest_name);

      setConfirmedGift({
        giftTitle: selectedGift.title,
        storeUrl: selectedGift.store_url,
        guestName: res.guest_name,
        status: res.status,
      });

      // Refresh public list so gift immediately reflects reserved state
      await onRefresh();

      // Fetch private shipping address ONLY after confirmed reservation
      if (res.has_shipping_address) {
        await loadShippingAddress(selectedGift.id, res.reservation_token);
      }
    } catch {
      setSubmitError(
        'Ocurrió un problema de conexión al apartar el regalo. Intenta de nuevo.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyAddress = async () => {
    if (!shippingAddress) return;
    try {
      await navigator.clipboard.writeText(formatShippingText(shippingAddress));
      setCopiedAddress(true);
      setTimeout(() => setCopiedAddress(false), 2500);
    } catch {
      // clipboard unavailable
    }
  };

  if (!data?.registry?.is_visible) {
    return null;
  }

  return (
    <section
      id="gift-registry"
      className="py-20 sm:py-24 bg-[var(--section-bg-alt)]"
      style={sectionStyle}
    >
      <div className="max-w-5xl mx-auto px-5 sm:px-6">
        <div className="text-center mb-10 sm:mb-12 space-y-3">
          <div className="inline-flex items-center justify-center h-12 w-12 rounded-2xl bg-[var(--card-bg)] border border-[var(--card-border)] text-accent mx-auto shadow-xs">
            <Gift className="h-6 w-6" />
          </div>
          <h3 className="text-3xl sm:text-4xl font-serif font-light text-[var(--text-primary)]">
            Mesa de Regalos
          </h3>
          {data.registry.welcome_message ? (
            <p className="text-[var(--text-secondary)] leading-relaxed max-w-xl mx-auto whitespace-pre-line text-sm sm:text-base">
              {data.registry.welcome_message}
            </p>
          ) : (
            <p className="text-[var(--text-secondary)] leading-relaxed max-w-xl mx-auto text-sm sm:text-base">
              Tu presencia es nuestro mejor regalo. Si deseas hacernos un obsequio, puedes elegir alguno de nuestra lista y apartarlo para evitar duplicados.
            </p>
          )}
        </div>

        {data.gifts.length === 0 ? (
          <div className="rounded-3xl bg-[var(--card-bg)] border border-[var(--card-border)] p-8 text-center text-sm text-[var(--text-secondary)]">
            Pronto compartiremos nuestra lista de regalos aquí.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {data.gifts.map((gift) => {
              const priceText = formatMxn(gift.price_mxn);
              const mySavedToken = readSavedReservationToken(gift.id);
              const isPurchasedAll =
                !gift.is_available && gift.purchased_count >= gift.quantity;

              return (
                <article
                  key={gift.id}
                  className={`rounded-3xl bg-[var(--card-bg)] border border-[var(--card-border)] overflow-hidden shadow-sm flex flex-col transition-all ${
                    gift.is_available ? 'hover:shadow-lg' : 'opacity-85'
                  }`}
                >
                  {/* Image */}
                  <div className="relative h-48 bg-black/5 flex items-center justify-center overflow-hidden">
                    {gift.image_url ? (
                      <img
                        src={gift.image_url}
                        alt={gift.title}
                        loading="lazy"
                        className={`h-full w-full object-cover ${
                          !gift.is_available ? 'grayscale-[40%]' : ''
                        }`}
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    ) : (
                      <Gift className="h-10 w-10 text-accent opacity-40" />
                    )}

                    {gift.store_name && (
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[10px] font-sans font-bold uppercase tracking-wider bg-black/70 text-white backdrop-blur-xs">
                        {gift.store_name}
                      </span>
                    )}

                    {!gift.is_available && (
                      <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-[10px] font-sans font-bold uppercase tracking-wider bg-emerald-600 text-white shadow-xs flex items-center gap-1">
                        <Check className="h-3 w-3" />
                        {isPurchasedAll ? 'Comprado' : 'Apartado'}
                      </span>
                    )}

                    {gift.is_available && gift.quantity > 1 && (
                      <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-[10px] font-sans font-bold bg-white/90 text-slate-800 shadow-xs">
                        {gift.available_count} disponibles
                      </span>
                    )}
                  </div>

                  {/* Content */}
                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-1.5 text-left">
                      <h4 className="font-sans font-bold text-base text-[var(--text-primary)] leading-snug line-clamp-2">
                        {gift.title}
                      </h4>
                      {priceText && (
                        <p className="font-sans text-lg font-extrabold text-accent">
                          {priceText}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2 pt-2">
                      {gift.is_available ? (
                        <button
                          type="button"
                          onClick={() => openReserveModal(gift)}
                          className="w-full py-3 px-4 rounded-xl bg-accent text-[var(--accent-contrast)] font-sans font-bold text-xs uppercase tracking-wider shadow-sm hover:opacity-95 active:scale-[0.99] transition-all cursor-pointer flex items-center justify-center gap-2"
                        >
                          <Gift className="h-4 w-4" />
                          <span>Apartar regalo</span>
                        </button>
                      ) : (
                        <div className="w-full py-2.5 px-4 rounded-xl border border-[var(--card-border)] bg-black/5 text-[var(--text-secondary)] font-sans font-bold text-xs uppercase tracking-wider text-center flex items-center justify-center gap-1.5">
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          <span>{isPurchasedAll ? 'Ya comprado' : 'Ya apartado'}</span>
                        </div>
                      )}

                      {gift.store_url && (
                        <a
                          href={gift.store_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full py-2.5 px-4 rounded-xl border border-[var(--card-border)] text-[var(--text-primary)] hover:border-accent hover:text-accent font-sans font-semibold text-xs uppercase tracking-wider transition-colors flex items-center justify-center gap-1.5 no-underline"
                        >
                          <span>Ver en la tienda</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}

                      {mySavedToken && data.registry.has_shipping_address && (
                        <button
                          type="button"
                          onClick={() => handleViewMyShippingAddress(gift)}
                          className="w-full py-2 px-3 rounded-xl text-[11px] font-sans font-bold text-accent hover:underline flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <MapPin className="h-3.5 w-3.5" />
                          <span>Ver dirección de envío</span>
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal: Apartar regalo / Ver dirección privada */}
      {selectedGift && (
        <div
          className="fixed inset-0 z-[1100] flex items-center justify-center bg-black/65 backdrop-blur-xs p-4 font-sans"
          role="dialog"
          aria-modal="true"
          aria-label="Apartar regalo"
        >
          <div className="bg-white text-slate-900 rounded-3xl w-full max-w-md max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-100 p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#DF3B94]">
                  Mesa de Regalos
                </p>
                <h4 className="text-lg font-extrabold text-slate-900 mt-0.5 leading-snug">
                  {confirmedGift ? '¡Regalo apartado!' : selectedGift.title}
                </h4>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Cerrar"
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {confirmedGift ? (
              <div className="space-y-4">
                <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="text-sm text-emerald-900">
                    <p className="font-bold">
                      Gracias, {confirmedGift.guestName}
                    </p>
                    <p className="text-xs text-emerald-800 mt-0.5">
                      Registramos <strong>{confirmedGift.giftTitle}</strong> como{' '}
                      <strong>
                        {confirmedGift.status === 'purchased' ? 'comprado' : 'apartado'}
                      </strong>{' '}
                      para evitar duplicados.
                    </p>
                  </div>
                </div>

                {loadingAddress ? (
                  <div className="rounded-2xl border border-slate-200 p-4 flex items-center gap-2 text-xs text-slate-500">
                    <Loader2 className="h-4 w-4 animate-spin text-[#DF3B94]" />
                    <span>Cargando dirección de envío…</span>
                  </div>
                ) : shippingAddress ? (
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800">
                        <MapPin className="h-4 w-4 text-[#DF3B94]" />
                        Dirección de envío
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyAddress}
                        className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 hover:border-slate-300 px-2.5 py-1 text-[11px] font-bold text-slate-700 cursor-pointer"
                      >
                        {copiedAddress ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-600" />
                            <span>Copiada</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            <span>Copiar</span>
                          </>
                        )}
                      </button>
                    </div>
                    <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed">
                      {formatShippingText(shippingAddress)}
                    </p>
                  </div>
                ) : null}

                <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                  {confirmedGift.storeUrl && (
                    <a
                      href={confirmedGift.storeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 py-3 px-4 rounded-xl bg-[#DF3B94] hover:bg-[#C2287B] text-white text-xs font-bold uppercase tracking-wider text-center inline-flex items-center justify-center gap-1.5 no-underline"
                    >
                      <span>Ir a la tienda</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={closeModal}
                    className="flex-1 py-3 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
                  >
                    Listo
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitReservation} className="space-y-4">
                {isPreviewMode && (
                  <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800">
                    <strong>Vista previa:</strong> estás viendo la invitación en modo preview; los apartados de prueba no se guardan.
                  </div>
                )}

                {submitError && (
                  <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3.5 flex items-start gap-2.5 text-xs text-rose-700">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{submitError}</span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Tu nombre completo *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="Ej. María González"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#DF3B94] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    WhatsApp o correo (opcional, para agradecimientos)
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={guestContact}
                    onChange={(e) => setGuestContact(e.target.value)}
                    placeholder="Ej. 477 123 4567"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#DF3B94] focus:outline-none"
                  />
                </div>

                <div>
                  <p className="text-xs font-bold text-slate-700 mb-2">Estado del regalo</p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setReserveStatus('reserved')}
                      className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                        reserveStatus === 'reserved'
                          ? 'border-[#DF3B94] bg-[#fdf2f8] text-[#C2287B]'
                          : 'border-slate-200 text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      Lo voy a apartar
                    </button>
                    <button
                      type="button"
                      onClick={() => setReserveStatus('purchased')}
                      className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                        reserveStatus === 'purchased'
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                          : 'border-slate-200 text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      Ya lo compré
                    </button>
                  </div>
                </div>

                {data.registry.has_shipping_address && (
                  <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
                    <Lock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    Al confirmar te mostraremos la dirección privada de envío.
                  </p>
                )}

                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#DF3B94] hover:bg-[#C2287B] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-md shadow-[#DF3B94]/20 cursor-pointer disabled:opacity-60"
                  >
                    {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    <span>Confirmar apartado</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
};

export default PublicGiftRegistrySection;
