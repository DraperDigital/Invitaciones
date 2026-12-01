import { useEffect, useRef, useState, type ReactNode } from 'react';
import { format, startOfMonth, endOfMonth, getDay, getDate } from 'date-fns';
import { es } from 'date-fns/locale';
import { Edit2 } from 'lucide-react';
import { T, useT } from '../../lib/templateTexts';
import { ICONS, pickIcon } from './lineIcons';
import './Medianoche.css';
import CoverPhoto from './CoverPhoto';

/**
 * Plantilla "Medianoche" (boda, Premium). Azul noche (editable) con plata:
 * boleto de apertura con sello, portada con escudo y nombres, historia en marco barroco,
 * calendario del mes, línea de tiempo curva con corazones, cuenta regresiva en medallón y
 * fotos del lugar en marcos plateados. Parallax en portada, estrellas y ornamentos.
 * Fotos: portada = foto principal; galería 1 = foto del boleto; galería 2 y 3 = fotos del lugar.
 */

interface Props {
    event: any;
    cfg: any;
    countdown: any;
    heroImageUrl: string | null;
    scrollToSection: (id: string) => void;
    onEditHero?: () => void;
}

const toUrl = (img: any) => (typeof img === 'string' ? img : img?.url) || '';

/* Remate barroco plateado (se usa en las 4 esquinas de cada marco) */
const Curl = ({ className }: { className: string }) => (
    <svg className={className} viewBox="0 0 90 90" fill="none" aria-hidden="true">
        <path d="M6 84V40C6 20 20 6 40 6h44" stroke="url(#mn-silver)" strokeWidth="3" />
        <path d="M14 84V44c0-16 14-30 30-30h40" stroke="url(#mn-silver)" strokeWidth="1.2" />
        <path d="M6 40c10 0 16-6 16-14s-6-12-12-10-6 10 0 12" stroke="url(#mn-silver)" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M40 6c0 10-6 16-14 16s-12-6-10-12 10-6 12 0" stroke="url(#mn-silver)" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="22" cy="22" r="4.5" fill="url(#mn-silver)" />
        <path d="M30 30c8 4 12 12 10 20M30 30c4 8 12 12 20 10" stroke="url(#mn-silver)" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
);

/* Marco plateado ornamentado */
function Ornate({ children, className = '', crest }: { children: ReactNode; className?: string; crest?: boolean }) {
    return (
        <div className={`mn-ornate ${className}`}>
            <Curl className="mn-curl mn-curl--tl" /><Curl className="mn-curl mn-curl--tr" />
            <Curl className="mn-curl mn-curl--bl" /><Curl className="mn-curl mn-curl--br" />
            {crest && (
                <svg className="mn-cartouche" viewBox="0 0 160 40" fill="none" aria-hidden="true">
                    <path d="M0 30c30 0 40-24 80-24s50 24 80 24" stroke="url(#mn-silver)" strokeWidth="2.5" />
                    <path d="M58 22c8-10 36-10 44 0" stroke="url(#mn-silver)" strokeWidth="1.5" />
                    <path d="M80 2l6 8-6 8-6-8z" fill="url(#mn-silver)" />
                </svg>
            )}
            <div className="mn-ornate-in">{children}</div>
        </div>
    );
}

const Heart = ({ n }: { n: string }) => (
    <span className="mn-heart"><svg viewBox="0 0 40 36" aria-hidden="true"><path d="M20 34S2 23 2 11a9 9 0 0 1 18-3 9 9 0 0 1 18 3c0 12-18 23-18 23z" /></svg><b>{n}</b></span>
);

export default function MedianocheHero({ event, cfg, countdown, heroImageUrl, scrollToSection, onEditHero }: Props) {
    const t = useT();
    const root = useRef<HTMLElement>(null);
    const [opened, setOpened] = useState(false);
    const [leaving, setLeaving] = useState(false);

    const blue: string = cfg?.mn_blue || '#13295C';
    const title: string = event?.title || '';
    const parts = title.split(/\s+(?:&|y|Y)\s+/);
    const nameA = (parts[0] || title).trim();
    const nameB = parts.length > 1 ? parts.slice(1).join(' & ').trim() : '';
    const iniA = (nameA[0] || '').toUpperCase();
    const iniB = (nameB[0] || '').toUpperCase();
    const date = event?.date_time ? new Date(event.date_time) : null;
    const valid = !!date && !isNaN(date.getTime());
    const gallery: string[] = (cfg?.gallery_images || cfg?.galleryImages || cfg?.gallery || []).map(toUrl).filter(Boolean);
    const ticketImg = gallery[0] || heroImageUrl || '';
    const venuePhotos = gallery.slice(1, 3);
    const itinerary: any[] = Array.isArray(cfg?.itinerary) ? cfg.itinerary.filter((i: any) => i && (i.title || i.event)) : [];
    const showCount = countdown && (countdown.days > 0 || countdown.hours > 0 || countdown.minutes > 0 || countdown.seconds > 0);

    /* Calendario del mes */
    const cal = (() => {
        if (!valid) return null;
        const first = startOfMonth(date!);
        const lead = (getDay(first) + 6) % 7; // lunes primero
        const total = getDate(endOfMonth(date!));
        return { lead, total, day: getDate(date!) };
    })();
    const weekdays = [t('lun', 'Lun'), t('mar', 'Mar'), t('mie', 'Mié'), t('jue', 'Jue'), t('vie', 'Vie'), t('sab', 'Sáb'), t('dom', 'Dom')];

    /* El azul elegido también pinta las secciones de abajo */
    useEffect(() => {
        const page = root.current?.closest('.theme-medianoche') as HTMLElement | null;
        page?.style.setProperty('--mn-blue', blue);
    }, [blue]);

    useEffect(() => {
        if (onEditHero || opened) { document.documentElement.style.overflow = ''; return; }
        document.documentElement.style.overflow = 'hidden';
        return () => { document.documentElement.style.overflow = ''; };
    }, [opened, onEditHero]);
    const open = () => { if (leaving) return; setLeaving(true); window.setTimeout(() => { setOpened(true); window.scrollTo(0, 0); }, 1400); };

    useEffect(() => {
        const el = root.current; if (!el) return;
        const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && e.target.classList.add('is-in')), { threshold: 0.14 });
        el.querySelectorAll('.mn-reveal').forEach((s) => io.observe(s));
        return () => io.disconnect();
    }, [opened, showCount, itinerary.length]);

    const SEG = 150;
    const pathD = (() => {
        const n = Math.max(itinerary.length, 1); let d = 'M200 0';
        for (let i = 0; i < n; i++) { const y0 = i * SEG; const side = i % 2 ? 330 : 70; d += ` C ${side} ${y0 + 35}, ${side} ${y0 + SEG - 35}, 200 ${y0 + SEG}`; }
        return { d, height: n * SEG };
    })();

    return (
        <section id="hero" ref={root} className="mn" style={{ ['--mn-blue' as any]: blue }}>
            <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
                <defs>
                    <linearGradient id="mn-silver" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0" stopColor="#f7f9fc" /><stop offset=".3" stopColor="#a9b2c3" /><stop offset=".55" stopColor="#ffffff" /><stop offset=".8" stopColor="#8d97aa" /><stop offset="1" stopColor="#dfe4ee" />
                    </linearGradient>
                </defs>
            </svg>
            {onEditHero && <button type="button" onClick={onEditHero} className="mn-edit" aria-label="Editar portada"><Edit2 className="h-4 w-4" /></button>}
            <div className="mn-stars mn-stars--a" aria-hidden="true" /><div className="mn-stars mn-stars--b" aria-hidden="true" />

            {/* Boleto de apertura */}
            {!opened && !onEditHero && (
                <div className={`mn-ticket ${leaving ? 'is-leaving' : ''}`} style={{ ['--mn-blue' as any]: blue }}>
                    <div className="mn-ticket-half mn-ticket-half--top">{ticketImg && <img src={ticketImg} alt="" />}</div>
                    <div className="mn-ticket-half mn-ticket-half--bot">{ticketImg && <img src={ticketImg} alt="" />}</div>
                    <div className="mn-ticket-ui">
                        <p className="mn-script mn-ticket-title"><T k="boleto_de_invitacion">Boleto de invitación</T></p>
                        <button type="button" className="mn-seal" onClick={open} aria-label={t('abrir', 'Abrir')}><span><T k="abrir">Abrir</T></span></button>
                        <p className="mn-ticket-txt"><T k="recibiste_esta_invitacion">Recibiste esta invitación porque queremos que estés con nosotros en nuestro día especial.</T></p>
                    </div>
                </div>
            )}

            {/* Portada */}
            <div className="mn-cover">
                <div className="mn-cover-bg">{heroImageUrl && <CoverPhoto src={heroImageUrl} alt={title} />}</div>
                <div className="mn-cover-tint" />
                <div className="mn-cover-txt">
                    <div className="mn-crest" aria-hidden="true">
                        <svg viewBox="0 0 80 96" fill="none"><path d="M40 4l32 10v30c0 24-14 40-32 48C22 84 8 68 8 44V14z" stroke="url(#mn-silver)" strokeWidth="2.4" /><path d="M40 12l24 8v24c0 18-10 31-24 38-14-7-24-20-24-38V20z" stroke="url(#mn-silver)" strokeWidth="1" /><path d="M28 2l12 6 12-6M40 0v8" stroke="url(#mn-silver)" strokeWidth="1.6" /></svg>
                        <span>{iniA}{iniB}</span>
                    </div>
                    <h1 className="mn-names"><span>{nameA}</span>{nameB && <><em>&amp;</em><span>{nameB}</span></>}</h1>
                    <p className="mn-caps"><T k="nuestra_boda">Nuestra boda</T></p>
                    {valid && <p className="mn-caps mn-cover-date">{format(date!, "d 'de' MMMM · yyyy", { locale: es })}</p>}
                </div>
            </div>

            {/* Historia */}
            <div className="mn-sec">
                <Ornate className="mn-ornate--paper mn-reveal" crest>
                    <p className="mn-story">{cfg?.story_text || cfg?.welcome_message || t('historia_texto', 'Nos encontramos en el momento perfecto, de la forma más inesperada. Lo que empezó con conversaciones sencillas se volvió risas, consuelo y un amor que se siente como hogar. Con cada pequeño momento, nuestra historia creció hasta convertirse en algo hermoso: una promesa, un equipo y nuestro para siempre.')}</p>
                </Ornate>
            </div>

            {/* Calendario */}
            {cal && (
                <div className="mn-sec">
                    <Ornate className="mn-reveal">
                        <div className="mn-cal-head"><span>{format(date!, 'MMMM', { locale: es })}</span><span>{format(date!, 'yyyy')}</span></div>
                        <div className="mn-cal">
                            {weekdays.map((w, i) => <i key={i}>{w}</i>)}
                            {Array.from({ length: cal.lead }).map((_, i) => <span key={`l${i}`} />)}
                            {Array.from({ length: cal.total }).map((_, i) => (
                                <span key={i} className={i + 1 === cal.day ? 'is-day' : ''}>
                                    {i + 1 === cal.day && <svg viewBox="0 0 40 36" aria-hidden="true"><path d="M20 34S2 23 2 11a9 9 0 0 1 18-3 9 9 0 0 1 18 3c0 12-18 23-18 23z" /></svg>}
                                    <b>{i + 1}</b>
                                </span>
                            ))}
                        </div>
                        <div className="mn-cal-bar"><span><T k="inicio">Inicio</T></span><b>{format(date!, 'HH:mm')}</b></div>
                    </Ornate>
                </div>
            )}

            {/* Línea de tiempo */}
            {itinerary.length > 0 && (
                <div className="mn-sec mn-sec--time">
                    <h2 className="mn-h2 mn-reveal"><T k="itinerario">Itinerario</T></h2>
                    <div className="mn-time" style={{ height: pathD.height + 40 }}>
                        <svg className="mn-time-path" viewBox={`0 0 400 ${pathD.height}`} preserveAspectRatio="none" aria-hidden="true"><path d={pathD.d} /></svg>
                        {itinerary.map((it, i) => (
                            <div key={i} className={`mn-time-item mn-reveal ${i % 2 ? '' : 'is-r'}`} style={{ top: i * SEG + 38 }}>
                                <i className="mn-time-ico">{ICONS[pickIcon(`${it.title || it.event || ''}`, i)]}</i>
                                <span className="mn-caps">{it.title || it.event}</span>
                                {it.time && <b>{it.time}</b>}
                            </div>
                        ))}
                        {itinerary.map((_, i) => <div key={`h${i}`} className="mn-time-heart" style={{ top: (i + 1) * SEG - 16 }}><Heart n={String(i + 1)} /></div>)}
                    </div>
                </div>
            )}

            {/* Cuenta regresiva */}
            {showCount && (
                <div className="mn-sec">
                    <div className="mn-medal mn-reveal">
                        <svg className="mn-medal-ring" viewBox="0 0 300 300" fill="none" aria-hidden="true">
                            <circle cx="150" cy="150" r="138" stroke="url(#mn-silver)" strokeWidth="5" />
                            <circle cx="150" cy="150" r="126" stroke="url(#mn-silver)" strokeWidth="1.2" />
                            {Array.from({ length: 24 }).map((_, i) => { const a = (i / 24) * Math.PI * 2; const x = 150 + 138 * Math.cos(a), y = 150 + 138 * Math.sin(a); return <circle key={i} cx={x} cy={y} r={i % 2 ? 4 : 7} fill="url(#mn-silver)" />; })}
                        </svg>
                        <div className="mn-medal-in">
                            <p className="mn-caps mn-caps--sm"><T k="tiempo_para_el_evento">Tiempo para el evento</T></p>
                            <div className="mn-count">
                                {[{ v: countdown.days, l: t('dias', 'Días') }, { v: countdown.hours, l: t('horas', 'Horas') }, { v: countdown.minutes, l: t('min', 'Min') }, { v: countdown.seconds, l: t('seg', 'Seg') }].map((it, i) => (
                                    <div key={i}><b>{Math.max(0, it.v || 0)}</b><span>{it.l}</span></div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Lugar */}
            {(event?.venue_name || venuePhotos.length > 0) && (
                <div className="mn-sec">
                    <h2 className="mn-h2 mn-reveal"><T k="el_lugar">El lugar</T></h2>
                    {venuePhotos.map((src, i) => (
                        <Ornate key={i} className={`mn-ornate--photo mn-reveal mn-photo-${i + 1}`}><img src={src} alt="" loading="lazy" /></Ornate>
                    ))}
                    {event?.venue_name && <p className="mn-venue mn-reveal">{event.venue_name}</p>}
                    {event?.venue_address && <p className="mn-small mn-reveal">{event.venue_address}</p>}
                    {event?.maps_link && <a className="mn-btn mn-reveal" href={event.maps_link} target="_blank" rel="noreferrer"><T k="como_llegar">Cómo llegar</T></a>}
                </div>
            )}

            <div className="mn-sec mn-sec--cta">
                <p className="mn-script mn-reveal"><T k="confirma_tu_asistencia">Confirma tu asistencia</T></p>
                <button type="button" className="mn-btn mn-btn--solid" onClick={() => scrollToSection('rsvp')}><T k="confirmar">Confirmar</T></button>
            </div>
        </section>
    );
}
