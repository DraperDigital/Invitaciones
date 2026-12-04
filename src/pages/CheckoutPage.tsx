import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { Check, ArrowLeft, ArrowRight, Heart, Crown, Loader2, CheckCircle2, ShieldCheck, Zap } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { isProOnlyTemplate } from '../lib/themePresets';
import { useAuth } from '../context/AuthContext';
import { getMetaBrowserIdentifiers, trackEvent } from '../lib/analytics';
import { referidoActual } from '../lib/referido';

const CHECKOUT_PLANS = {
    clasico: {
        name: 'Clásica',
        price: 499,
        icon: Heart,
        color: 'text-stone-500',
        bg: 'bg-stone-100',
        features: [
            'Información del evento',
            'Cuenta regresiva',
            'Ubicación con mapa',
            'Galería de fotos',
            'Confirmación WhatsApp simple',
            'Save the Date (+$299 opcional)'
        ]
    },
    pro: {
        name: 'Pro',
        price: 1699,
        icon: Zap,
        color: 'text-rose-500',
        bg: 'bg-rose-50',
        features: [
            'Dashboard en tiempo real',
            'Pases digitales con código QR',
            'Recordatorios automáticos',
            'Control de pases y acompañantes',
            'Importación masiva (Excel)',
            'Métricas de visualización',
            'Save the Date (+$299 opcional)'
        ]
    },
    premium: {
        name: 'Premium',
        price: 2499,
        icon: Crown,
        color: 'text-emerald-500',
        bg: 'bg-emerald-50',
        features: [
            'Todo lo del plan Pro',
            'Diseño desde cero por expertos',
            'Save the Date digital incluido',
            'Código QR para invitados',
            'Control de acceso (Check-in)',
            'Dominio personalizado (.com)',
            'Soporte prioritario'
        ]
    },
    concierge: {
        name: 'Concierge',
        price: 4499,
        icon: Crown,
        color: 'text-amber-500',
        bg: 'bg-amber-50',
        features: [
            'Todo lo del plan Premium',
            'Incluye Invitto Confirma',
            'Save the Date digital incluido',
            '3 rondas + llamada + reconfirmación',
            'Lista final 15 días antes o 100% reembolso',
            'Atención a dudas de tus invitados',
            'Reporte final de asistencia'
        ]
    }
};

export default function CheckoutPage() {
    const [searchParams, setSearchParams] = useSearchParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const planId = searchParams.get('plan') || 'pro';

    const [isProcessing, setIsProcessing] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [couponCode, setCouponCode] = useState('');
    const [couponError, setCouponError] = useState<string | null>(null);
    const [appliedCoupon, setAppliedCoupon] = useState<{
        code: string;
        finalPrice: number;
        message: string;
        isFullDiscount: boolean;
        discountType: 'override' | 'percent' | 'full';
    } | null>(null);
    const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);

    // Fallback when ?id= is missing from the URL (browser back, manual nav, etc.)
    const [draftEvents, setDraftEvents] = useState<{ id: string; title: string; date_time: string | null }[]>([]);
    const [draftLookupDone, setDraftLookupDone] = useState(false);

    // Pre-fill user details from localStorage, user_metadata or event
    const initialName = (typeof window !== 'undefined' ? localStorage.getItem('invitto_user_name') : null) || user?.user_metadata?.full_name || user?.user_metadata?.name || '';
    const initialPhone = (typeof window !== 'undefined' ? localStorage.getItem('invitto_user_phone') : null) || user?.user_metadata?.phone || (user as any)?.phone || '';

    const [formData, setFormData] = useState({
        name: initialName,
        email: user?.email || '',
        phone: initialPhone,
        waOk: false,
        cardNumber: '',
        expiry: '',
        cvv: '',
        eventType: 'wedding',
        eventDate: ''
    });

    const eventId = searchParams.get('id');
    const promoCoupon = searchParams.get('coupon');

    // Auto-sync profile name / phone / event host details if empty
    useEffect(() => {
        if (!user) return;
        const storedName = localStorage.getItem('invitto_user_name') || user.user_metadata?.full_name || user.user_metadata?.name || '';
        const storedPhone = localStorage.getItem('invitto_user_phone') || user.user_metadata?.phone || (user as any).phone || '';

        setFormData(prev => ({
            ...prev,
            email: prev.email || user.email || '',
            name: prev.name || storedName,
            phone: prev.phone || storedPhone
        }));
    }, [user]);

    // If event exists, prefill host name if still missing
    useEffect(() => {
        if (!eventId) return;
        let cancelled = false;
        (async () => {
            const { data } = await supabase.from('events').select('title, theme_config').eq('id', eventId).maybeSingle();
            if (cancelled || !data) return;
            // Las plantillas con parallax no entran en Clásica: se cobra como Pro
            if (planId === 'clasico' && isProOnlyTemplate(data.theme_config?.theme)) {
                const next = new URLSearchParams(searchParams);
                next.set('plan', 'pro');
                next.set('upgraded', 'template');
                setSearchParams(next, { replace: true });
            }
            const eventHost = data.title || data.theme_config?.title;
            if (eventHost) {
                setFormData(prev => ({
                    ...prev,
                    name: prev.name || eventHost
                }));
            }
        })();
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [eventId, planId]);

    const lastTrackedCheckoutPlanRef = useRef<string | null>(null);
    const selectedPlan = CHECKOUT_PLANS[planId as keyof typeof CHECKOUT_PLANS] || CHECKOUT_PLANS.premium;

    useEffect(() => {
        if (!user) {
            navigate(`/login?redirect=/checkout?plan=${planId}`);
        } else if (lastTrackedCheckoutPlanRef.current !== planId) {
            lastTrackedCheckoutPlanRef.current = planId;
            trackEvent('begin_checkout', {
                value: selectedPlan.price,
                currency: 'MXN',
                content_ids: [planId],
                content_type: 'product',
                num_items: 1,
            });
        }
    }, [user, navigate, planId, selectedPlan.price]);

    // Pre-fill the coupon field if it arrived via ?coupon= (from the launch promo popup)
    useEffect(() => {
        if (promoCoupon && !couponCode) {
            setCouponCode(promoCoupon.toUpperCase());
        }
    }, [promoCoupon, couponCode]);

    // If user landed here without ?id=, look up their latest draft events
    // (typically caused by hitting the browser back button or pasting a URL).
    useEffect(() => {
        if (!user || eventId || draftLookupDone) return;
        let cancelled = false;
        (async () => {
            const { data } = await supabase
                .from('events')
                .select('id, title, date_time')
                .eq('user_id', user.id)
                .eq('is_published', false)
                .order('created_at', { ascending: false })
                .limit(5);
            if (cancelled) return;
            setDraftEvents(data ?? []);
            setDraftLookupDone(true);
        })();
        return () => { cancelled = true; };
    }, [user, eventId, draftLookupDone]);

    const selectDraftEvent = (id: string) => {
        const next = new URLSearchParams(searchParams);
        next.set('id', id);
        setSearchParams(next, { replace: true });
    };

    const plans = CHECKOUT_PLANS;

    const handleApplyCoupon = async () => {
        if (!couponCode) return;
        setIsApplyingCoupon(true);
        setCouponError(null);

        try {
            if (!eventId) {
                throw new Error("Selecciona la invitación para la que quieres aplicar el cupón.");
            }

            const cleanCode = couponCode.trim().toUpperCase();

            // Usar la función RPC validar_cupon de invitto
            const { data: rpcData, error: rpcError } = await supabase
                .schema('invitto')
                .rpc('validar_cupon', { 
                    p_code: cleanCode, 
                    p_plan: planId 
                });

            if (rpcError) {
                console.error('Error RPC validar_cupon:', rpcError);
                throw new Error("Error al validar el cupón.");
            }

            const couponData = Array.isArray(rpcData) ? rpcData[0] : rpcData;

            if (!couponData || !couponData.code) {
                throw new Error("Cupón inválido o no encontrado.");
            }

            // 2. Validar que active sea true
            if (couponData.active === false) {
                throw new Error("Este cupón no se encuentra activo.");
            }

            // 3. Validar que expires_at no haya pasado
            if (couponData.expires_at && new Date(couponData.expires_at).getTime() < Date.now()) {
                throw new Error("Este cupón ya ha expirado.");
            }

            // 4. Validar que current_uses < max_uses
            if (
                typeof couponData.max_uses === 'number' &&
                typeof couponData.current_uses === 'number' &&
                couponData.current_uses >= couponData.max_uses
            ) {
                throw new Error("Este cupón ya alcanzó su límite máximo de usos.");
            }

            // 5. Validar allowed_plans / plan_id: si está vacío, aplica a cualquier plan
            const rawPlans = (couponData as any).allowed_plans ?? couponData.plan_id ?? null;
            let allowedPlans: string[] = [];
            if (Array.isArray(rawPlans)) {
                allowedPlans = rawPlans.map((p) => String(p).trim().toLowerCase()).filter(Boolean);
            } else if (typeof rawPlans === 'string') {
                allowedPlans = rawPlans.split(',').map((p) => p.trim().toLowerCase()).filter(Boolean);
            }
            if (allowedPlans.length > 0 && !allowedPlans.includes(planId.toLowerCase())) {
                const nice = allowedPlans.map((p) => plans[p as keyof typeof plans]?.name || p).join(' y ');
                throw new Error(`Este cupón solo es válido para los planes ${nice}.`);
            }

            // 6. Calcular el precio según las reglas:
            // 1) si el cupón tiene override_price, usa ese precio;
            // 2) si tiene discount_percent, cobra el precio del plan menos ese porcentaje (redondeado a pesos);
            // 3) solo si no tiene ninguno de los dos, cubre el plan completo (INVITTO26, INVITTO26PRO, PRUEBA-CARLOS).
            const originalPrice = selectedPlan.price;
            let finalPrice = originalPrice;
            let message = '';
            let discountType: 'override' | 'percent' | 'full' = 'full';

            const hasOverride = couponData.override_price !== null && couponData.override_price !== undefined && couponData.override_price !== '' && !isNaN(Number(couponData.override_price));
            const hasPercent = couponData.discount_percent !== null && couponData.discount_percent !== undefined && couponData.discount_percent !== '' && !isNaN(Number(couponData.discount_percent));

            if (hasOverride) {
                finalPrice = Math.max(0, Math.round(Number(couponData.override_price)));
                discountType = 'override';
                if (finalPrice === 0) {
                    message = `¡Cupón aplicado exitosamente! El plan ${selectedPlan.name} ha sido cubierto al 100%.`;
                } else {
                    const saving = Math.max(0, originalPrice - finalPrice);
                    message = `Cupón aplicado: precio especial de $${finalPrice.toLocaleString('es-MX')} MXN${saving > 0 ? ` (ahorras $${saving.toLocaleString('es-MX')} MXN)` : ''}`;
                }
            } else if (hasPercent) {
                const percent = Math.min(100, Math.max(0, Number(couponData.discount_percent)));
                const discount = Math.round((originalPrice * percent) / 100);
                finalPrice = Math.max(0, originalPrice - discount);
                discountType = 'percent';
                if (finalPrice === 0 || percent === 100) {
                    message = `Cupón aplicado: 100% de descuento (el plan ${selectedPlan.name} queda cubierto al 100%)`;
                } else {
                    message = `Cupón aplicado: ${percent}% de descuento`;
                }
            } else {
                // Sin override_price ni discount_percent -> cubre el 100%
                finalPrice = 0;
                discountType = 'full';
                message = `¡Cupón aplicado exitosamente! El plan ${selectedPlan.name} ha sido cubierto al 100%.`;
            }

            setAppliedCoupon({
                code: cleanCode,
                discountType,
                finalPrice,
                message,
                isFullDiscount: finalPrice === 0
            });
        } catch (err: any) {
            console.error('Coupon error:', err);
            setCouponError(err.message);
            setAppliedCoupon(null);
        } finally {
            setIsApplyingCoupon(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user) return;

        setIsProcessing(true);
        setError(null);

        try {
            if (!eventId) {
                setError('Selecciona o crea una invitación antes de continuar con el pago.');
                setIsProcessing(false);
                return;
            }

            // Si el cupón cubre el 100% (gratuito)
            if (appliedCoupon && appliedCoupon.isFullDiscount) {
                const { data, error: applyError } = await supabase.functions.invoke('apply-coupon', {
                    body: { 
                        couponCode: appliedCoupon.code,
                        eventId: eventId,
                        planId: planId
                    }
                });

                if (applyError) {
                    let errorMessage = applyError.message;
                    try {
                        const body = await applyError.context.json();
                        if (body && body.error) errorMessage = body.error;
                    } catch (_) {}
                    throw new Error(errorMessage);
                }

                if (data && data.error) {
                    throw new Error(data.error);
                }

                setIsSuccess(true);
                trackEvent('purchase', {
                    transaction_id: eventId,
                    coupon: appliedCoupon.code,
                    value: 0,
                    currency: 'MXN',
                    content_ids: [planId],
                    content_type: 'product',
                    num_items: 1,
                }, {
                    eventID: `purchase_coupon_${eventId}`,
                });
                setTimeout(() => {
                    navigate(`/dashboard/design/${eventId}?upgrade=success`);
                }, 1500);
                return;
            }

            // Si es con pago (normal o con descuento parcial)
            const effectiveEmail = (formData.email && formData.email.trim()) || user?.email || undefined;
            const { fbp, fbc } = getMetaBrowserIdentifiers();

            const { data, error } = await supabase.functions.invoke('create-checkout-session', {
                body: { 
                    planId: planId,
                    eventId: eventId,
                    origin: window.location.origin,
                    eventSourceUrl: window.location.href,
                    email: effectiveEmail,
                    fbp: fbp || undefined,
                    fbc: fbc || undefined,
                    coupon: appliedCoupon ? appliedCoupon.code : undefined,
                    // Link de afiliado (?ref=) con el que llegó la persona, para su comisión
                    ref: referidoActual(),
                    // Para Vendora: de qué anuncio vino, su WhatsApp y si aceptó que le escriban
                    utm: (window as any).vendora?.utm?.() || undefined,
                    name: formData.name || undefined,
                    phone: formData.phone || undefined,
                    waOk: formData.waOk || undefined
                }
            });

            if (error) {
                console.error("Function error:", error);
                throw error;
            }

            if (data?.url) {
                // Redirect user to Stripe Checkout
                window.location.href = data.url;
            } else {
                throw new Error("No se pudo obtener la URL de pago.");
            }

        } catch (err: any) {
            console.error('Checkout error:', err);
            setError('Error al iniciar la pasarela de pago: ' + err.message);
            setIsProcessing(false);
        }
    };

    if (isSuccess) {
        return (
            <div className="min-h-screen bg-[#FDFBF7] flex items-center justify-center p-8">
                <div className="max-w-xl w-full bg-white rounded-[3rem] p-16 text-center shadow-[0_40px_100px_-20px_rgba(0,0,0,0.1)] animate-in fade-in zoom-in duration-700">
                    <div className="inline-flex items-center justify-center h-24 w-24 rounded-full bg-emerald-50 mb-10">
                        <CheckCircle2 className="h-12 w-12 text-emerald-500" />
                    </div>
                    <h2 className="text-5xl font-serif text-[#1B2E1D] mb-6 tracking-tight">¡Bienvenido a la Élite!</h2>
                    <p className="text-xl text-stone-500 font-light italic leading-relaxed mb-12">
                        Tu pago por el <span className="text-[#BD7474] font-bold">Plan {selectedPlan.name}</span> se ha procesado con éxito. <br />
                        Tu panel de control ahora tiene superpoderes.
                    </p>
                    <div className="flex items-center justify-center gap-4 text-stone-300">
                        <Loader2 className="h-5 w-5 animate-spin" />
                        <span className="text-[10px] uppercase font-bold tracking-[0.3em]">Preparando tu experiencia...</span>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#FDFBF7] font-sans selection:bg-[#DF3B94]/10">
            {/* Header */}
            <header className="py-5 sm:py-6 border-b border-slate-100 bg-white/80 backdrop-blur-xl sticky top-0 z-50">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 md:px-8 flex justify-between items-center gap-2">
                    <Link to={eventId ? `/planes?id=${eventId}` : "/planes"} className="group flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 hover:text-[#222B38] transition-all shrink-0">
                        <ArrowLeft className="h-4 w-4 group-hover:-translate-x-1 shrink-0" />
                        <span className="hidden sm:inline">Volver a Planes</span>
                    </Link>
                    <div className="flex items-center gap-2 text-center min-w-0">
                        <span className="text-base sm:text-xl md:text-2xl font-display font-extrabold text-[#222B38] truncate">Finalizar Orden</span>
                    </div>
                    <div className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-[10px] uppercase font-bold tracking-wider shrink-0">
                        <ShieldCheck className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-emerald-500 shrink-0" />
                        <span className="hidden sm:inline">Pago Seguro SSL</span>
                    </div>
                </div>
            </header>

            <div className="py-12 md:py-16 px-6 md:px-8">
                <div className="mx-auto max-w-7xl">
                    {/* Onboarding cuando el usuario llega sin invitación ni borradores */}
                    {!eventId && draftLookupDone && draftEvents.length === 0 ? (
                        <div className="max-w-2xl mx-auto my-4 p-8 md:p-12 bg-white rounded-3xl border border-slate-200/80 shadow-xl text-center space-y-6">
                            <div className="w-16 h-16 bg-[#fdf2f8] text-[#DF3B94] rounded-2xl flex items-center justify-center mx-auto border border-[#fbcfe8]">
                                <Heart className="h-8 w-8" />
                            </div>
                            <div className="space-y-2">
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-[10px] font-bold uppercase tracking-wider">
                                    ✓ Diseña primero · Pagas después
                                </span>
                                <h2 className="text-2xl md:text-3xl font-display font-extrabold text-[#222B38]">
                                    Crea tu borrador gratis en 2 minutos
                                </h2>
                                <p className="text-slate-600 text-sm md:text-base max-w-lg mx-auto leading-relaxed">
                                    En Invitto no pagas por adelantado. Personaliza tu diseño, fecha y música con total libertad. El <strong>Plan {selectedPlan.name} (${selectedPlan.price} MXN)</strong> solo se activa cuando estés listo para publicar y enviar a tus invitados.
                                </p>
                            </div>

                            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                                <Link
                                    to={`/dashboard/new?plan=${planId}`}
                                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-[#DF3B94] text-white rounded-xl text-xs uppercase font-bold tracking-wider hover:bg-[#C52A7C] transition-all shadow-lg shadow-[#DF3B94]/25"
                                >
                                    <span>Diseñar mi invitación gratis</span>
                                    <ArrowRight className="h-4 w-4" />
                                </Link>
                                <Link
                                    to="/ejemplos"
                                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-slate-100 text-slate-700 rounded-xl text-xs uppercase font-bold tracking-wider hover:bg-slate-200 transition-colors"
                                >
                                    Ver ejemplos interactivos
                                </Link>
                            </div>

                            <div className="pt-4 border-t border-slate-100 flex items-center justify-center gap-6 text-xs text-slate-400 font-medium">
                                <span>Sin tarjeta requerida para crear</span>
                                <span>•</span>
                                <span>Garantía de reembolso de 7 días</span>
                            </div>
                        </div>
                    ) : (
                        <>
                            {/* Selector de borradores — mostrado solo cuando el usuario tiene borradores previos */}
                            {!eventId && draftLookupDone && draftEvents.length > 0 && (
                                <div className="mb-12 p-8 md:p-10 bg-amber-50 border border-amber-200 rounded-3xl max-w-3xl mx-auto space-y-6">
                                    <div className="flex items-start gap-4">
                                        <div className="h-12 w-12 bg-amber-100 rounded-2xl flex items-center justify-center text-amber-700 flex-shrink-0">
                                            <CheckCircle2 className="h-6 w-6" />
                                        </div>
                                        <div>
                                            <h3 className="text-xl font-display font-extrabold text-[#222B38] mb-1">¿Para qué invitación es este pago?</h3>
                                            <p className="text-sm text-slate-600">Selecciona tu borrador existente o crea uno nuevo.</p>
                                        </div>
                                    </div>
                                    <div className="space-y-3">
                                        {draftEvents.map((d) => (
                                            <button
                                                key={d.id}
                                                onClick={() => selectDraftEvent(d.id)}
                                                className="w-full flex items-center justify-between gap-4 p-5 bg-white border border-slate-100 rounded-2xl hover:border-[#DF3B94] hover:shadow-md transition-all text-left group"
                                            >
                                                <div>
                                                    <p className="font-display font-bold text-base text-[#222B38] group-hover:text-[#DF3B94] transition-colors">{d.title || 'Evento sin título'}</p>
                                                    {d.date_time && (
                                                        <p className="text-xs text-slate-400 mt-0.5">
                                                            {new Date(d.date_time).toLocaleDateString('es-MX', { day: '2-digit', month: 'long', year: 'numeric' })}
                                                        </p>
                                                    )}
                                                </div>
                                                <span className="text-xs uppercase font-bold tracking-wider text-[#DF3B94] flex items-center gap-1">Seleccionar →</span>
                                            </button>
                                        ))}
                                    </div>
                                    <Link
                                        to={`/dashboard/new?plan=${planId}`}
                                        className="inline-flex items-center gap-2 text-xs uppercase font-bold tracking-wider text-[#DF3B94] hover:underline"
                                    >
                                        + Crear una nueva invitación
                                    </Link>
                                </div>
                            )}

                            <div className="grid lg:grid-cols-12 gap-12 lg:gap-16 items-start">
                        {/* Form Section */}
                        <div className="lg:col-span-7 space-y-8">
                            <form onSubmit={handleSubmit} className="space-y-8">
                                {/* Informacion de Contacto */}
                                <div className="p-8 md:p-10 bg-white rounded-3xl border border-slate-100 shadow-sm space-y-6">
                                    <div className="flex items-center gap-4 border-b border-slate-100 pb-6">
                                        <div className="h-12 w-12 bg-slate-50 rounded-2xl flex items-center justify-center text-[#DF3B94]">
                                            <Zap className="h-6 w-6" />
                                        </div>
                                        <div>
                                            <h3 className="text-xl md:text-2xl font-display font-extrabold text-[#222B38]">Información del Cliente</h3>
                                            <p className="text-xs text-slate-500">Datos para la recepción de tu comprobante y activación.</p>
                                        </div>
                                    </div>
                                    
                                    <div className="grid md:grid-cols-2 gap-6">
                                        <div className="space-y-2">
                                            <label className="text-xs uppercase font-bold tracking-wider text-slate-400 ml-1">Nombre Completo</label>
                                            <input 
                                                type="text" 
                                                required
                                                className="w-full p-4 bg-slate-50 rounded-2xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#DF3B94]/20 focus:border-[#DF3B94] focus:bg-white transition-all text-[#222B38] text-sm" 
                                                placeholder="Ej. Ana García"
                                                value={formData.name}
                                                onChange={(e) => {
                                                    const val = e.target.value;
                                                    setFormData(prev => ({ ...prev, name: val }));
                                                    try { localStorage.setItem('invitto_user_name', val); } catch {}
                                                }}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-xs uppercase font-bold tracking-wider text-slate-400 ml-1">Teléfono WhatsApp</label>
                                            <input 
                                                type="tel" 
                                                required
                                                className="w-full p-4 bg-slate-50 rounded-2xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#DF3B94]/20 focus:border-[#DF3B94] focus:bg-white transition-all text-[#222B38] text-sm" 
                                                placeholder="+52 55 ..."
                                                value={formData.phone}
                                                onChange={(e) => {
                                                    const val = e.target.value;
                                                    setFormData(prev => ({ ...prev, phone: val }));
                                                    try { localStorage.setItem('invitto_user_phone', val); } catch {}
                                                }}
                                            />
                                        </div>
                                        <label className="md:col-span-2 flex items-start gap-3 text-sm text-slate-600 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                className="mt-1 h-4 w-4 accent-[#DF3B94]"
                                                checked={formData.waOk}
                                                onChange={(e) => setFormData(prev => ({ ...prev, waOk: e.target.checked }))}
                                            />
                                            <span>Quiero que me escriban por WhatsApp para ayudarme con mi invitación</span>
                                        </label>
                                        <div className="md:col-span-2 space-y-2">
                                            <label className="text-xs uppercase font-bold tracking-wider text-slate-400 ml-1">Correo Electrónico</label>
                                            <input 
                                                type="email" 
                                                disabled
                                                className="w-full p-4 bg-slate-100 rounded-2xl border border-slate-200 text-slate-500 text-sm font-medium" 
                                                value={formData.email}
                                            />
                                        </div>
                                    </div>
                                </div>

                                {/* Sección de Código de Descuento */}
                                <div className="p-8 md:p-10 bg-white rounded-3xl border border-slate-100 shadow-sm space-y-6">
                                    <div className="flex items-center gap-4 border-b border-slate-100 pb-6">
                                        <div className="h-12 w-12 bg-slate-50 rounded-2xl flex items-center justify-center text-[#DF3B94]">
                                            <Crown className="h-6 w-6" />
                                        </div>
                                        <div>
                                            <h3 className="text-xl md:text-2xl font-display font-extrabold text-[#222B38]">¿Tienes un Código Promocional?</h3>
                                            <p className="text-xs text-slate-500">Ingresa tu cupón de descuento o prueba gratuita.</p>
                                        </div>
                                    </div>

                                    <div className="space-y-3">
                                        <label className="text-xs uppercase font-bold tracking-wider text-slate-400 ml-1">Código de Promoción</label>
                                        <div className="flex gap-3">
                                            <input 
                                                type="text" 
                                                className="w-full p-4 bg-slate-50 rounded-2xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#DF3B94]/20 focus:border-[#DF3B94] focus:bg-white transition-all text-[#222B38] font-mono tracking-wider uppercase text-sm" 
                                                placeholder="Ej. INVITTO26PRO"
                                                value={couponCode}
                                                onChange={(e) => {
                                                    setCouponCode(e.target.value.toUpperCase());
                                                    setCouponError(null);
                                                    if (appliedCoupon) setAppliedCoupon(null);
                                                }}
                                            />
                                            <button
                                                type="button"
                                                onClick={handleApplyCoupon}
                                                disabled={!couponCode || isApplyingCoupon || appliedCoupon !== null}
                                                className="px-8 bg-[#DF3B94] text-white rounded-2xl text-xs uppercase font-bold tracking-wider hover:bg-[#C52A7C] transition-all shadow-md disabled:opacity-50 shrink-0 cursor-pointer"
                                            >
                                                {isApplyingCoupon ? (
                                                    <Loader2 className="h-4 w-4 animate-spin" />
                                                ) : appliedCoupon ? (
                                                    'Aplicado'
                                                ) : (
                                                    'Aplicar'
                                                )}
                                            </button>
                                        </div>
                                        {couponError && <p className="text-xs text-rose-500 ml-1">{couponError}</p>}
                                        {appliedCoupon && (
                                            <p className="text-xs text-emerald-600 ml-1 font-bold">
                                                {appliedCoupon.message}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                {error && (
                                    <div className="p-5 bg-rose-50 text-rose-600 rounded-2xl text-xs uppercase font-bold tracking-wider text-center border border-rose-200">
                                        {error}
                                    </div>
                                )}

                                <button 
                                    type="submit" 
                                    disabled={isProcessing}
                                    className="group relative w-full py-5 bg-[#DF3B94] text-white rounded-2xl text-xs uppercase font-bold tracking-[0.2em] shadow-xl hover:bg-[#C52A7C] transition-all disabled:opacity-50 overflow-hidden active:scale-[0.99] cursor-pointer"
                                >
                                    {isProcessing ? (
                                        <div className="flex items-center justify-center gap-3">
                                            <Loader2 className="h-5 w-5 animate-spin" />
                                            Procesando Orden...
                                        </div>
                                    ) : (
                                        <span>
                                            {appliedCoupon && appliedCoupon.isFullDiscount
                                                ? "Continuar al Dashboard" 
                                                : `Confirmar y Pagar — $${(appliedCoupon ? appliedCoupon.finalPrice : selectedPlan.price).toLocaleString('es-MX')} MXN`}
                                        </span>
                                    )}
                                </button>
                                
                                <p className="text-xs text-center text-slate-400 font-normal">
                                    Al completar tu compra, aceptas nuestros <Link to="/terminos-y-condiciones" className="underline hover:text-slate-700">Términos de Servicio</Link> y <Link to="/aviso-de-privacidad" className="underline hover:text-slate-700">Privacidad</Link>.
                                </p>
                            </form>
                        </div>

                        {/* Order Summary Section */}
                        <div className="lg:col-span-5">
                            <div className="p-8 md:p-10 bg-[#222B38] text-white rounded-3xl sticky top-28 shadow-2xl border border-slate-800 relative overflow-hidden space-y-8">
                                <div className="absolute top-0 right-0 w-64 h-64 bg-[#DF3B94]/20 rounded-full blur-[80px] -z-0 pointer-events-none" />
                                
                                <div className="relative z-10 space-y-8">
                                    <div className="space-y-2">
                                        <span className="px-3 py-1 bg-[#DF3B94]/20 text-[#DF3B94] border border-[#DF3B94]/30 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider">
                                            Resumen de Orden
                                        </span>
                                        <h2 className="text-3xl font-display font-extrabold tracking-tight">Detalle Final</h2>
                                    </div>

                                    {/* Plan Highlight */}
                                    <div className="p-6 bg-white/5 rounded-2xl border border-white/10 flex items-center gap-5 backdrop-blur-sm">
                                        <div className={`h-14 w-14 rounded-2xl flex items-center justify-center ${selectedPlan.bg} shrink-0`}>
                                            <selectedPlan.icon className={`h-7 w-7 ${selectedPlan.color}`} />
                                        </div>
                                        <div>
                                            <h4 className="text-xl font-display font-extrabold">Plan {selectedPlan.name}</h4>
                                            <p className="text-xs text-slate-300 font-mono uppercase tracking-wider mt-0.5">Acceso Completo</p>
                                        </div>
                                    </div>

                                    {/* Features Checklist */}
                                    <div className="space-y-4">
                                        <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Beneficios incluidos:</p>
                                        {selectedPlan.features.map((f, i) => (
                                            <div key={i} className="flex items-center gap-3">
                                                <div className="h-5 w-5 rounded-full bg-[#DF3B94]/20 flex items-center justify-center shrink-0">
                                                    <Check className="h-3 w-3 text-[#DF3B94]" />
                                                </div>
                                                <span className="text-sm font-medium text-slate-300">{f}</span>
                                            </div>
                                        ))}
                                    </div>

                                    {/* Total */}
                                    {appliedCoupon ? (
                                        <div className="pt-8 border-t border-white/10 space-y-3">
                                            <div className="flex justify-between items-center text-sm text-slate-400">
                                                <span>Precio original</span>
                                                <span className="line-through">${selectedPlan.price.toLocaleString('es-MX')} MXN</span>
                                            </div>
                                            <div className="flex justify-between items-center text-xs font-bold text-emerald-400">
                                                <span>{appliedCoupon.message}</span>
                                                <span>-${(selectedPlan.price - appliedCoupon.finalPrice).toLocaleString('es-MX')} MXN</span>
                                            </div>
                                            <div className="flex justify-between items-end pt-2 border-t border-white/10">
                                                <span className="text-slate-300 text-sm font-medium">Inversión Total</span>
                                                <span className="text-4xl font-display font-extrabold tracking-tight text-white">
                                                    ${appliedCoupon.finalPrice.toLocaleString('es-MX')}{' '}
                                                    <span className="text-base font-normal text-slate-400">MXN</span>
                                                </span>
                                            </div>
                                            <div className="flex justify-end gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400">
                                                <Check className="h-4 w-4" /> Incluye impuestos
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="pt-8 border-t border-white/10 space-y-2">
                                            <div className="flex justify-between items-end">
                                                <span className="text-slate-400 text-sm">Inversión Total</span>
                                                <span className="text-4xl font-display font-extrabold tracking-tight">
                                                    ${selectedPlan.price.toLocaleString('es-MX')}{' '}
                                                    <span className="text-base font-normal text-slate-400">MXN</span>
                                                </span>
                                            </div>
                                            <div className="flex justify-end gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400">
                                                <Check className="h-4 w-4" /> Incluye impuestos
                                            </div>
                                        </div>
                                    )}

                                    {/* Trust & Guarantee */}
                                    <div className="pt-4 border-t border-white/10 space-y-2.5">
                                        <div className="flex items-center gap-2.5 text-xs text-slate-300">
                                            <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
                                            <span>Pago 100% seguro con encriptación SSL y Stripe</span>
                                        </div>
                                        <div className="flex items-center gap-2.5 text-xs text-slate-300">
                                            <Heart className="h-4 w-4 text-rose-400 shrink-0" />
                                            <span>Soporte personalizado vía WhatsApp para tu evento</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    </div>
</div>
    );
}
