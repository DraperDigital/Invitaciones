import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Mail, MapPin, MessageCircle, Phone, Clock, Send } from 'lucide-react';
import Seo from '../components/Seo';
import { SITE_URL, SUPPORT_EMAIL, WHATSAPP_SUPPORT_URL } from '../lib/constants';

const CONTACT_JSONLD = [
    {
        '@context': 'https://schema.org',
        '@type': 'ContactPage',
        name: 'Contacto — Invitto',
        url: `${SITE_URL}/contacto`,
        inLanguage: 'es-MX',
        mainEntity: {
            '@type': 'Organization',
            '@id': `${SITE_URL}/#organization`,
            name: 'Invitto',
            url: SITE_URL,
            email: SUPPORT_EMAIL,
            telephone: '+52-56-5031-4529',
            contactPoint: [
                {
                    '@type': 'ContactPoint',
                    telephone: '+52-56-5031-4529',
                    email: SUPPORT_EMAIL,
                    contactType: 'customer support',
                    availableLanguage: ['Spanish'],
                    areaServed: 'MX',
                },
            ],
            address: {
                '@type': 'PostalAddress',
                addressLocality: 'León',
                addressRegion: 'Guanajuato',
                addressCountry: 'MX',
            },
        },
    },
];

export default function ContactPage() {
    const [name, setName] = useState('');
    const [eventType, setEventType] = useState('Boda');
    const [message, setMessage] = useState('');

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        const text = `Hola equipo de Invitto, soy ${name || 'un cliente'}. Mi evento es: ${eventType}. ${message}`.trim();
        window.open(`${WHATSAPP_SUPPORT_URL}?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
    };

    return (
        <div className="min-h-screen bg-white text-[#222B38] font-sans">
            <Seo
                title="Contacto y Soporte — Invitto México"
                description="Contacta al equipo de Invitto por correo (soporte@invitto.com.mx), teléfono o WhatsApp (+52 56 5031 4529). Atención en español para eventos en México."
                path="/contacto"
                jsonLd={CONTACT_JSONLD}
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

            <main className="max-w-5xl mx-auto px-6 py-16 grid lg:grid-cols-2 gap-12 items-start">
                <div className="space-y-6">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-pink-50 border border-pink-200 text-[#DF3B94] text-xs font-bold uppercase tracking-wider">
                        Soporte y Ventas
                    </span>
                    <h1 className="text-3xl sm:text-5xl font-display font-extrabold tracking-tight text-[#222B38]">
                        Hablemos de tu evento.
                    </h1>
                    <p className="text-base text-slate-600 leading-relaxed">
                        ¿Tienes dudas sobre qué plan elegir, cómo funcionan los pases QR o quieres cotizar el servicio Concierge? Escríbenos directamente.
                    </p>

                    <div className="space-y-4 pt-2">
                        <a
                            href={`mailto:${SUPPORT_EMAIL}`}
                            className="flex items-center gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200 hover:border-[#DF3B94] transition-colors"
                        >
                            <div className="w-10 h-10 rounded-xl bg-pink-50 text-[#DF3B94] flex items-center justify-center shrink-0">
                                <Mail className="h-5 w-5" />
                            </div>
                            <div>
                                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Correo electrónico</p>
                                <p className="text-sm font-bold text-[#222B38]">{SUPPORT_EMAIL}</p>
                            </div>
                        </a>

                        <a
                            href="tel:+525650314529"
                            className="flex items-center gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200 hover:border-[#DF3B94] transition-colors"
                        >
                            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                                <Phone className="h-5 w-5" />
                            </div>
                            <div>
                                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Teléfono y WhatsApp</p>
                                <p className="text-sm font-bold text-[#222B38]">+52 56 5031 4529</p>
                            </div>
                        </a>

                        <a
                            href={WHATSAPP_SUPPORT_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-4 p-4 rounded-2xl bg-[#25D366]/10 border border-[#25D366]/30 hover:bg-[#25D366]/15 transition-colors"
                        >
                            <div className="w-10 h-10 rounded-xl bg-[#25D366] text-white flex items-center justify-center shrink-0">
                                <MessageCircle className="h-5 w-5" />
                            </div>
                            <div>
                                <p className="text-xs font-bold uppercase tracking-wider text-emerald-800">Atención inmediata</p>
                                <p className="text-sm font-bold text-[#222B38]">Abrir chat en WhatsApp</p>
                            </div>
                        </a>

                        <div className="flex items-center gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                            <div className="w-10 h-10 rounded-xl bg-slate-200/70 text-slate-700 flex items-center justify-center shrink-0">
                                <MapPin className="h-5 w-5" />
                            </div>
                            <div>
                                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Ubicación y horario</p>
                                <p className="text-sm font-semibold text-[#222B38]">León, Guanajuato, México</p>
                                <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                                    <Clock className="h-3 w-3" /> Lunes a sábado · 9:00 a 20:00 h (CST)
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                <form
                    onSubmit={handleSubmit}
                    {...({
                        toolname: 'contact_invitto_support',
                        tooldescription: 'Envía una consulta o solicitud de asesoría al equipo de soporte de Invitto por WhatsApp.',
                    } as Record<string, string>)}
                    className="p-6 sm:p-8 rounded-3xl bg-slate-50 border border-slate-200 space-y-5 shadow-sm"
                >
                    <h2 className="text-xl font-display font-bold text-[#222B38]">Envíanos un mensaje rápido</h2>

                    <div className="space-y-1.5">
                        <label htmlFor="contact-name" className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                            Tu nombre
                        </label>
                        <input
                            id="contact-name"
                            name="name"
                            type="text"
                            required
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Ej. Ana Sofía"
                            className="w-full px-4 py-3 rounded-xl bg-white border border-slate-200 text-sm outline-none focus:border-[#DF3B94]"
                        />
                    </div>

                    <div className="space-y-1.5">
                        <label htmlFor="contact-event" className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                            Tipo de evento
                        </label>
                        <select
                            id="contact-event"
                            name="eventType"
                            value={eventType}
                            onChange={(e) => setEventType(e.target.value)}
                            className="w-full px-4 py-3 rounded-xl bg-white border border-slate-200 text-sm outline-none focus:border-[#DF3B94]"
                        >
                            <option value="Boda">Boda</option>
                            <option value="XV Años">XV Años</option>
                            <option value="Cumpleaños / Infantil">Cumpleaños / Infantil</option>
                            <option value="Bautizo / Comunión">Bautizo / Comunión</option>
                            <option value="Baby Shower">Baby Shower</option>
                            <option value="Evento Corporativo">Evento Corporativo</option>
                            <option value="Otro">Otro</option>
                        </select>
                    </div>

                    <div className="space-y-1.5">
                        <label htmlFor="contact-message" className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                            ¿En qué podemos ayudarte?
                        </label>
                        <textarea
                            id="contact-message"
                            name="message"
                            rows={4}
                            required
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            placeholder="Cuéntanos sobre tu evento, fecha estimada o dudas sobre los planes..."
                            className="w-full px-4 py-3 rounded-xl bg-white border border-slate-200 text-sm outline-none focus:border-[#DF3B94] resize-none"
                        />
                    </div>

                    <button
                        type="submit"
                        className="w-full py-3.5 px-5 rounded-xl bg-[#DF3B94] hover:bg-[#C52A7C] text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                        <Send className="h-4 w-4" />
                        <span>Enviar consulta por WhatsApp</span>
                    </button>
                </form>
            </main>

            <footer className="border-t border-slate-200 py-8 px-6 text-center text-xs text-slate-500">
                <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-center gap-4">
                    <Link to="/" className="hover:text-[#DF3B94]">Inicio</Link>
                    <Link to="/nosotros" className="hover:text-[#DF3B94]">Nosotros</Link>
                    <Link to="/planes" className="hover:text-[#DF3B94]">Planes</Link>
                    <Link to="/terminos-y-condiciones" className="hover:text-[#DF3B94]">Términos y Condiciones</Link>
                    <Link to="/aviso-de-privacidad" className="hover:text-[#DF3B94]">Aviso de Privacidad</Link>
                </div>
            </footer>
        </div>
    );
}
