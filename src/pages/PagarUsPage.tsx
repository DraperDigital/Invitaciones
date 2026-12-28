// /pagar-us — pago en dólares (Vendora) para quien viene de invitto.com.mx/us.
// 1. Pide entrar o crear cuenta (como cualquier página del panel).
// 2. Si la cuenta ya tiene un plan en dólares pagado, lo usa sin volver a cobrar.
// 3. Si no, manda al checkout de Vendora con una referencia ligada a esta cuenta
//    (y a la invitación, si viene). Al pagar, Vendora avisa a Invitto y el plan se activa.
// El checkout en pesos de México no se usa ni se toca aquí.

import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2, ShieldCheck, CheckCircle2, ArrowLeft } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { setMarket, USD_PRICES } from '../lib/market';

const PLAN_NAMES: Record<string, string> = {
    clasico: 'Clásica',
    pro: 'Pro',
    premium: 'Premium',
    concierge: 'Concierge',
};

type Estado =
    | { tipo: 'cargando' }
    | { tipo: 'elegir' }
    | { tipo: 'pagar'; url: string }
    | { tipo: 'credito'; plan: string }
    | { tipo: 'confirmando' }
    | { tipo: 'error'; mensaje: string };

async function invocar(fn: string, body: Record<string, unknown>) {
    const { data, error } = await supabase.functions.invoke(fn, { body });
    if (error) {
        let msg = error.message;
        try {
            const b = await (error as { context: Response }).context.json();
            if (b?.error) msg = b.error;
        } catch { /* sin cuerpo */ }
        throw new Error(msg);
    }
    if (data?.error) throw new Error(data.error);
    return data;
}

export default function PagarUsPage() {
    const [searchParams, setSearchParams] = useSearchParams();
    const navigate = useNavigate();
    const { user, loading } = useAuth();
    const plan = (searchParams.get('plan') || '').toLowerCase();
    const eventId = searchParams.get('id');
    const volvioDePagar = searchParams.get('pagado') === '1';

    const [estado, setEstado] = useState<Estado>({ tipo: 'cargando' });
    const [email, setEmail] = useState<string>('');
    const [trabajando, setTrabajando] = useState(false);

    useEffect(() => { setMarket('us'); }, []);

    // Entrar o crear cuenta primero
    useEffect(() => {
        if (loading) return;
        if (!user) {
            const aqui = window.location.pathname + window.location.search;
            navigate(`/login?redirect=${encodeURIComponent(aqui)}`, { replace: true });
        }
    }, [user, loading, navigate]);

    const preparar = useCallback(async () => {
        try {
            const data = await invocar('vendora-checkout', {
                plan: PLAN_NAMES[plan] ? plan : undefined,
                eventId: eventId || undefined,
            });
            if (data.email) setEmail(data.email);
            if (data.credito) {
                setEstado({ tipo: 'credito', plan: data.credito.plan });
            } else if (data.url) {
                setEstado({ tipo: 'pagar', url: data.url });
            } else {
                setEstado({ tipo: 'elegir' });
            }
        } catch (e) {
            // Sin plan elegido el servidor responde "Plan no válido": se muestra el selector
            if (!PLAN_NAMES[plan]) setEstado({ tipo: 'elegir' });
            else setEstado({ tipo: 'error', mensaje: e instanceof Error ? e.message : String(e) });
        }
    }, [plan, eventId]);

    // Regreso desde Vendora: esperar el aviso del pago unos segundos
    const confirmar = useCallback(async () => {
        setEstado({ tipo: 'confirmando' });
        for (let i = 0; i < 12; i++) {
            try {
                const data = await invocar('vendora-checkout', { consultar: true });
                if (data.email) setEmail(data.email);
                const u = data.ultimo;
                if (u?.estado === 'usado' && u.usado_en_event) {
                    navigate(`/dashboard/design/${u.usado_en_event}?upgrade=success`, { replace: true });
                    return;
                }
                if (data.credito) {
                    setEstado({ tipo: 'credito', plan: data.credito.plan });
                    return;
                }
            } catch { /* reintenta */ }
            await new Promise((r) => setTimeout(r, 3000));
        }
        setEstado({
            tipo: 'error',
            mensaje: 'Tu pago aún no se confirma. Si ya pagaste, no vuelvas a pagar: en unos minutos tu plan aparece aquí, o escríbenos a soporte@invitto.com.mx.',
        });
    }, [navigate]);

    useEffect(() => {
        if (!user) return;
        if (volvioDePagar) confirmar();
        else preparar();
    }, [user, volvioDePagar, preparar, confirmar]);

    const elegirPlan = (p: string) => {
        const next = new URLSearchParams(searchParams);
        next.set('plan', p);
        setSearchParams(next, { replace: true });
    };

    const usarPlan = async () => {
        if (!eventId) return;
        setTrabajando(true);
        try {
            await invocar('usar-plan-pagado', { eventId });
            navigate(`/dashboard/design/${eventId}?upgrade=success`, { replace: true });
        } catch (e) {
            setEstado({ tipo: 'error', mensaje: e instanceof Error ? e.message : String(e) });
            setTrabajando(false);
        }
    };

    const caja = 'max-w-xl w-full bg-white rounded-3xl border border-slate-200/80 shadow-xl p-8 md:p-10 space-y-6';
    const boton = 'w-full inline-flex items-center justify-center gap-2 py-4 bg-[#DF3B94] text-white rounded-2xl text-xs uppercase font-bold tracking-[0.15em] hover:bg-[#C52A7C] transition-all disabled:opacity-50';
    const cuenta = email ? (
        <p className="text-xs text-slate-500 text-center">
            Tu plan queda en la cuenta <strong className="text-slate-700">{email}</strong>. Entra con ella cuando vuelvas.
        </p>
    ) : null;

    return (
        <div className="min-h-screen bg-[#FDFBF7] flex flex-col items-center justify-center p-6 font-sans">
            <div className={caja}>
                <Link to={eventId ? `/dashboard/design/${eventId}` : '/us/'} className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 hover:text-[#222B38]">
                    <ArrowLeft className="h-4 w-4" /> Volver
                </Link>

                {(estado.tipo === 'cargando' || (!user && !loading)) && (
                    <div className="flex items-center justify-center gap-3 py-10 text-slate-500">
                        <Loader2 className="h-5 w-5 animate-spin" /> Preparando tu pago en dólares…
                    </div>
                )}

                {user && estado.tipo === 'elegir' && (
                    <>
                        <h1 className="text-2xl md:text-3xl font-display font-extrabold text-[#222B38]">Elige tu plan</h1>
                        <div className="space-y-3">
                            {Object.keys(PLAN_NAMES).map((p) => (
                                <button key={p} type="button" onClick={() => elegirPlan(p)}
                                    className="w-full flex items-center justify-between p-5 bg-white border border-slate-200 rounded-2xl hover:border-[#DF3B94] hover:shadow-md transition-all text-left">
                                    <span className="font-display font-bold text-[#222B38]">Plan {PLAN_NAMES[p]}</span>
                                    <span className="font-bold text-[#DF3B94]">US${USD_PRICES[p]}</span>
                                </button>
                            ))}
                        </div>
                    </>
                )}

                {user && estado.tipo === 'pagar' && (
                    <>
                        <h1 className="text-2xl md:text-3xl font-display font-extrabold text-[#222B38]">
                            Plan {PLAN_NAMES[plan]} · US${USD_PRICES[plan]}
                        </h1>
                        <p className="text-sm text-slate-600 leading-relaxed">
                            Pagas una sola vez, en dólares. {eventId
                                ? 'Al confirmarse el pago, tu plan se activa y tu invitación se publica sola.'
                                : 'Al confirmarse el pago, tu plan queda en tu cuenta y se activa cuando publiques tu invitación, sin volver a pagar.'}
                        </p>
                        <button type="button" className={boton} onClick={() => { window.location.href = estado.url; }}>
                            Pagar US${USD_PRICES[plan]} en dólares
                        </button>
                        <p className="flex items-center justify-center gap-2 text-xs text-slate-500">
                            <ShieldCheck className="h-4 w-4 text-emerald-500" /> Pago seguro con tarjeta
                        </p>
                        {cuenta}
                    </>
                )}

                {user && estado.tipo === 'credito' && (
                    <>
                        <div className="flex items-center gap-3">
                            <CheckCircle2 className="h-8 w-8 text-emerald-500 shrink-0" />
                            <h1 className="text-2xl font-display font-extrabold text-[#222B38]">
                                Tu plan {PLAN_NAMES[estado.plan] || estado.plan} ya está pagado
                            </h1>
                        </div>
                        {eventId ? (
                            <>
                                <p className="text-sm text-slate-600">Publica esta invitación con tu plan. No se te cobra otra vez.</p>
                                <button type="button" className={boton} onClick={usarPlan} disabled={trabajando}>
                                    {trabajando ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Publicar con mi plan pagado'}
                                </button>
                            </>
                        ) : (
                            <>
                                <p className="text-sm text-slate-600">Arma tu invitación. Cuando la publiques, tu plan se activa sin volver a pagar.</p>
                                <Link to={`/dashboard/new?plan=${estado.plan}&mercado=us`} className={boton}>Crear mi invitación</Link>
                                <Link to="/dashboard" className="block text-center text-xs font-bold uppercase tracking-wider text-[#DF3B94] hover:underline">
                                    Ya tengo una invitación
                                </Link>
                            </>
                        )}
                        {cuenta}
                    </>
                )}

                {user && estado.tipo === 'confirmando' && (
                    <div className="flex items-center justify-center gap-3 py-10 text-slate-500">
                        <Loader2 className="h-5 w-5 animate-spin" /> Confirmando tu pago…
                    </div>
                )}

                {user && estado.tipo === 'error' && (
                    <div className="p-5 bg-rose-50 text-rose-700 rounded-2xl text-sm border border-rose-200">{estado.mensaje}</div>
                )}
            </div>
        </div>
    );
}
