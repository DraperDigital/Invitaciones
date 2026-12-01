import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, Mail, MapPin, MessageCircle, Phone, ShieldCheck, Sparkles } from 'lucide-react';
import Seo from '../components/Seo';
import { SITE_URL, SUPPORT_EMAIL, WHATSAPP_SUPPORT_URL } from '../lib/constants';

const ABOUT_JSONLD = [
    {
        '@context': 'https://schema.org',
        '@type': 'AboutPage',
        name: 'Acerca de Invitto',
        url: `${SITE_URL}/nosotros`,
        inLanguage: 'es-MX',
        about: { '@id': `${SITE_URL}/#organization` },
    },
    {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        '@id': `${SITE_URL}/#organization`,
        name: 'Invitto',
        legalName: 'Invitto México',
        url: SITE_URL,
        logo: `${SITE_URL}/logo.png`,
        description: 'Plataforma mexicana de invitaciones digitales inteligentes con confirmación de asistencia en tiempo real por WhatsApp, pases QR y planeador de eventos.',
        email: SUPPORT_EMAIL,
        telephone: '+52-56-5031-4529',
        address: {
            '@type': 'PostalAddress',
            addressLocality: 'León',
            addressRegion: 'Guanajuato',
            addressCountry: 'MX',
        },
        areaServed: { '@type': 'Country', name: 'México' },
        sameAs: [
            'https://www.instagram.com/invitto.mx/',
            'https://www.facebook.com/invitto.mx/',
            'https://www.tiktok.com/@invitto.mx',
            WHATSAPP_SUPPORT_URL,
        ],
    },
];

export default function AboutPage() {
    return (
        <div className="min-h-screen bg-white text-[#222B38] font-sans">
            <Seo
                title="Acerca de Invitto — Invitaciones Digitales en México"
                description="Conoce a Invitto, la plataforma mexicana de invitaciones digitales con RSVP en tiempo real, pases QR y planeador de eventos. Hecho en León, Guanajuato."
                path="/nosotros"
                jsonLd={ABOUT_JSONLD}
            />

            <header className="border-b border-slate-200 bg-white/95 backdrop-blur-md sticky top-0 z-30">
                <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
                    <Link to="/" className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600 hover:text-[#DF3B94] transition-colors">
                        <ArrowLeft className="h-4 w-4" />
                        <span>Volver al inicio</span>
                    </Link>
                    <Link to="/planes" className="px-4 py-2 rounded-xl bg-[#DF3B94] hover:bg-[#C52A7C] text-white text-xs font-bold transition-colors">
                        Ver planes
                    </Link>
                </div>
            </header>

            <main className="max-w-4xl mx-auto px-6 py-16 space-y-14">
                <section className="space-y-4">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-pink-50 border border-pink-200 text-[#DF3B94] text-xs font-bold uppercase tracking-wider">
                        <Sparkles className="h-3.5 w-3.5" /> Acerca de Invitto
                    </span>
                    <h1 className="text-3xl sm:text-5xl font-display font-extrabold tracking-tight text-[#222B38]">
                        Invitaciones digitales hechas en México para organizar tu evento sin estrés.
                    </h1>
                    <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
                        <strong>Invitto</strong> nació en León, Guanajuato con una misión clara: ayudar a parejas, familias y anfitriones en México a compartir invitaciones digitales memorables mientras mantienen control total de sus confirmaciones de asistencia (RSVP), pases individuales con QR y planeación del evento.
                    </p>
                </section>

                <section className="grid sm:grid-cols-3 gap-6">
                    <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                        <CheckCircle2 className="h-6 w-6 text-[#DF3B94]" />
                        <h2 className="text-base font-bold text-[#222B38]">Pago único en MXN</h2>
                        <p className="text-sm text-slate-600 leading-relaxed">
                            Sin suscripciones ocultas ni cobros en dólares. Pagas una sola vez por evento con precios transparentes desde $499 MXN.
                        </p>
                    </div>
                    <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                        <ShieldCheck className="h-6 w-6 text-emerald-600" />
                        <h2 className="text-base font-bold text-[#222B38]">Privacidad y soporte real</h2>
                        <p className="text-sm text-slate-600 leading-relaxed">
                            Operamos conforme a la LFPDPPP, procesamos pagos seguros con Stripe y atendemos dudas directamente por WhatsApp y correo.
                        </p>
                    </div>
                    <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                        <MapPin className="h-6 w-6 text-amber-600" />
                        <h2 className="text-base font-bold text-[#222B38]">Hecho en México</h2>
                        <p className="text-sm text-slate-600 leading-relaxed">
                            Diseñado para la cultura de bodas, XV años, bautizos y fiestas en todo México: CDMX, Guadalajara, Monterrey, León y más.
                        </p>
                    </div>
                </section>

                <section className="p-8 rounded-3xl bg-[#222B38] text-white space-y-5">
                    <h2 className="text-2xl font-display font-bold">¿Quieres hablar con nuestro equipo?</h2>
                    <p className="text-sm text-slate-300 max-w-2xl">
                        Si tienes dudas sobre nuestros planes, necesitas factura (CFDI) o buscas el servicio Concierge, contáctanos por cualquiera de nuestros canales oficiales.
                    </p>
                    <div className="flex flex-wrap gap-3 pt-1">
                        <a
                            href={`mailto:${SUPPORT_EMAIL}`}
                            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-colors"
                        >
                            <Mail className="h-4 w-4" />
                            <span>{SUPPORT_EMAIL}</span>
                        </a>
                        <a
                            href="tel:+525650314529"
                            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-colors"
                        >
                            <Phone className="h-4 w-4" />
                            <span>+52 56 5031 4529</span>
                        </a>
                        <a
                            href={WHATSAPP_SUPPORT_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#25D366] hover:bg-[#20ba5a] text-white text-xs font-bold transition-colors"
                        >
                            <MessageCircle className="h-4 w-4" />
                            <span>WhatsApp Soporte</span>
                        </a>
                        <Link
                            to="/contacto"
                            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#DF3B94] hover:bg-[#C52A7C] text-white text-xs font-bold transition-colors"
                        >
                            <span>Ir a Contacto</span>
                            <ArrowRight className="h-4 w-4" />
                        </Link>
                    </div>
                </section>
            </main>

            <footer className="border-t border-slate-200 py-8 px-6 text-center text-xs text-slate-500">
                <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-center gap-4">
                    <Link to="/" className="hover:text-[#DF3B94]">Inicio</Link>
                    <Link to="/planes" className="hover:text-[#DF3B94]">Planes</Link>
                    <Link to="/ejemplos" className="hover:text-[#DF3B94]">Ejemplos</Link>
                    <Link to="/contacto" className="hover:text-[#DF3B94]">Contacto</Link>
                    <Link to="/terminos-y-condiciones" className="hover:text-[#DF3B94]">Términos y Condiciones</Link>
                    <Link to="/aviso-de-privacidad" className="hover:text-[#DF3B94]">Aviso de Privacidad</Link>
                </div>
            </footer>
        </div>
    );
}
