import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Cookie, X } from 'lucide-react';
import { initAnalytics } from '../lib/analytics';

export const EVENTO_CONSENTIMIENTO_COOKIES = 'invitto:consentimiento-cookies';

export default function CookieBanner() {
    const [isVisible, setIsVisible] = useState(false);
    const [isInputFocusedOnMobile, setIsInputFocusedOnMobile] = useState(false);
    const location = useLocation();

    // No mostrar el banner a invitados que están viendo una invitación
    const isInvitationPage =
        location.pathname.startsWith('/i/') ||
        location.pathname.startsWith('/std/') ||
        location.pathname.startsWith('/preview/') ||
        location.pathname.startsWith('/invitacion/') ||
        location.pathname === '/carlos-y-frida' ||
        location.pathname === '/carlosyfrida';

    useEffect(() => {
        if (isInvitationPage) {
            setIsVisible(false);
            return;
        }
        try {
            const consent = localStorage.getItem('invitto_cookie_consent');
            if (!consent) {
                // Pequeño retardo para no interferir con la carga inicial
                const timer = setTimeout(() => setIsVisible(true), 1200);
                return () => clearTimeout(timer);
            }
        } catch {
            // Si localStorage está bloqueado, no mostramos el banner
        }
    }, [isInvitationPage]);

    // En móvil, ocultar temporalmente la barra mientras el usuario escribe en un input
    // para que el aviso nunca tape el campo de contraseña ni el botón de registro/login.
    useEffect(() => {
        if (!isVisible) return;

        const isEditableTarget = (el: EventTarget | null) => {
            if (!(el instanceof HTMLElement)) return false;
            const tag = el.tagName;
            return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
        };

        const handleFocusIn = (e: FocusEvent) => {
            if (window.innerWidth < 768 && isEditableTarget(e.target)) {
                setIsInputFocusedOnMobile(true);
            }
        };

        const handleFocusOut = () => {
            setTimeout(() => {
                if (!isEditableTarget(document.activeElement)) {
                    setIsInputFocusedOnMobile(false);
                }
            }, 120);
        };

        document.addEventListener('focusin', handleFocusIn);
        document.addEventListener('focusout', handleFocusOut);
        return () => {
            document.removeEventListener('focusin', handleFocusIn);
            document.removeEventListener('focusout', handleFocusOut);
        };
    }, [isVisible]);

    const handleConsent = (choice: 'all' | 'essential') => {
        try {
            localStorage.setItem('invitto_cookie_consent', choice);
        } catch {
            // Manejar posibles excepciones de storage
        }
        if (choice === 'all') {
            initAnalytics();
        }
        setIsVisible(false);
        // Avisa a otros elementos flotantes (p. ej. la burbuja de WhatsApp) que ya pueden aparecer.
        window.dispatchEvent(new Event(EVENTO_CONSENTIMIENTO_COOKIES));
    };

    if (!isVisible || isInvitationPage || isInputFocusedOnMobile) return null;

    return (
        <aside
            aria-label="Aviso de cookies"
            className="fixed inset-x-0 bottom-0 md:inset-x-auto md:right-6 md:bottom-6 md:max-w-md z-40 transition-all duration-200 animate-in fade-in slide-in-from-bottom-4"
        >
            {/* Móvil: barra inferior compacta con safe-area para no tapar formularios ni CTAs */}
            <div className="md:hidden bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-[0_-8px_24px_rgba(15,23,42,0.12)] px-3.5 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom,0px))] text-[#222B38]">
                <div className="flex items-center justify-between gap-2.5">
                    <p className="text-[11px] text-slate-600 leading-snug flex-1 min-w-0">
                        Usamos cookies esenciales y analíticas.{' '}
                        <Link to="/cookies" className="text-[#DF3B94] font-semibold underline">
                            Más info
                        </Link>
                    </p>
                    <div className="flex items-center gap-1.5 shrink-0">
                        <button
                            type="button"
                            onClick={() => handleConsent('essential')}
                            className="py-1.5 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-bold transition-colors active:scale-95 cursor-pointer whitespace-nowrap"
                        >
                            Solo necesarias
                        </button>
                        <button
                            type="button"
                            onClick={() => handleConsent('all')}
                            className="py-1.5 px-3 bg-[#DF3B94] hover:bg-[#C52A7C] text-white rounded-lg text-[11px] font-bold transition-colors active:scale-95 cursor-pointer whitespace-nowrap"
                        >
                            Aceptar
                        </button>
                        <button
                            type="button"
                            onClick={() => handleConsent('essential')}
                            aria-label="Cerrar y usar solo cookies necesarias"
                            className="p-1 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>
                </div>
            </div>

            {/* Desktop: tarjeta flotante compacta en esquina inferior derecha */}
            <div className="hidden md:block bg-white rounded-3xl p-5 shadow-2xl border border-slate-200/90 text-[#222B38] space-y-3.5">
                <div className="flex items-start gap-3">
                    <div className="h-9 w-9 rounded-2xl bg-[#fdf2f8] text-[#DF3B94] flex items-center justify-center flex-shrink-0">
                        <Cookie className="h-5 w-5" />
                    </div>
                    <div className="flex-1 space-y-1">
                        <p className="text-sm font-bold text-[#222B38] flex items-center justify-between">
                            <span>Privacidad y Cookies</span>
                            <button
                                type="button"
                                onClick={() => handleConsent('essential')}
                                aria-label="Cerrar y usar solo cookies necesarias"
                                className="text-slate-400 hover:text-slate-600 transition-colors p-1 cursor-pointer"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </p>
                        <p className="text-xs text-slate-600 leading-relaxed">
                            Usamos cookies esenciales para tu sesión y pagos, y analíticas anónimas para mejorar Invitto. Consulta nuestra{' '}
                            <Link to="/cookies" className="text-[#DF3B94] font-semibold underline hover:text-[#C52A7C]">
                                Política de Cookies
                            </Link>.
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2 pt-0.5">
                    <button
                        type="button"
                        onClick={() => handleConsent('essential')}
                        className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors active:scale-95 text-center cursor-pointer"
                    >
                        Solo necesarias
                    </button>
                    <button
                        type="button"
                        onClick={() => handleConsent('all')}
                        className="flex-1 py-2.5 px-4 bg-[#DF3B94] hover:bg-[#C52A7C] text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-[#DF3B94]/20 active:scale-95 text-center cursor-pointer"
                    >
                        Aceptar todas
                    </button>
                </div>
            </div>
        </aside>
    );
}
