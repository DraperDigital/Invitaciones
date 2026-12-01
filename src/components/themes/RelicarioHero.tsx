import { useEffect, useRef, useState } from 'react';
import { format, addDays } from 'date-fns';
import { es } from 'date-fns/locale';
import { Edit2 } from 'lucide-react';
import { T, useT } from '../../lib/templateTexts';
import { ICONS, pickIcon } from './lineIcons';
import './Relicario.css';
import CoverPhoto from './CoverPhoto';

/**
 * Plantilla "Relicario" (XV años, plan Clásica). Blanco y negro con un acento rosa editable:
 * portada con el nombre en manuscrita y "MIS XV", código de música, moño, Save the Date con
 * calendario, relicario de corazón con dos fotos de niña, cuenta regresiva en franja negra
 * ondulada, recepción, itinerario con íconos y dress code con paleta y siluetas.
 * Fotos: portada = foto principal; galería 1 y 2 = fotos del relicario.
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
const pad = (n: number) => String(Math.max(0, n || 0)).padStart(2, '0');

const Sparkle = ({ className = '' }: { className?: string }) => (
    <svg className={`rl-spark ${className}`} viewBox="0 0 40 40" aria-hidden="true"><path d="M20 0c1.4 11 4 16.6 20 20-16 3.4-18.6 9-20 20-1.4-11-4-16.6-20-20C16 16.6 18.6 11 20 0z" /></svg>
);

const Wave = ({ flip, className = '' }: { flip?: boolean; className?: string }) => (
    <svg className={`rl-wave ${flip ? 'rl-wave--flip' : ''} ${className}`} viewBox="0 0 400 40" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 40V22c22-12 44-12 66 0s44 12 66 0 44-12 66 0 44 12 66 0 44-12 70 0 44 12 66 0V40z" />
    </svg>
);

const Bow = () => (
    <svg className="rl-bow" viewBox="0 0 400 90" fill="none" aria-hidden="true">
        <path d="M0 62c60-36 110 20 170-4M230 58c60 26 110-40 170-6" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
        <path d="M200 46c-24-26-62-34-66-14-4 18 34 22 66 14z" fill="currentColor" />
        <path d="M200 46c24-26 62-34 66-14 4 18-34 22-66 14z" fill="currentColor" />
        <path d="M194 50c-12 14-22 28-26 40l12-4 12-30M206 50c12 14 22 28 26 40l-12-4-12-30" fill="currentColor" />
        <ellipse cx="200" cy="47" rx="9" ry="8" fill="currentColor" />
        <path d="M150 30c14 0 30 8 38 14M250 30c-14 0-30 8-38 14" stroke="#555" strokeWidth="1.2" opacity=".6" />
    </svg>
);

/* Corazón de relicario con foto */
function HeartPhoto({ src, id, rot }: { src: string; id: string; rot: number }) {
    return (
        <svg className="rl-heart" viewBox="0 0 120 110" style={{ rotate: `${rot}deg` }} aria-hidden="true">
            <defs>
                <clipPath id={`rlc-${id}`}><path d="M60 100S12 72 12 38a24 24 0 0 1 48-6 24 24 0 0 1 48 6c0 34-48 62-48 62z" /></clipPath>
                <linearGradient id={`rlg-${id}`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#f4f4f4" /><stop offset=".35" stopColor="#9a9a9a" /><stop offset=".6" stopColor="#e8e8e8" /><stop offset="1" stopColor="#7d7d7d" />
                </linearGradient>
            </defs>
            <path d="M60 108S4 76 4 37a30 30 0 0 1 56-12 30 30 0 0 1 56 12c0 39-56 71-56 71z" fill={`url(#rlg-${id})`} />
            {src ? <image href={src} x="8" y="6" width="104" height="100" preserveAspectRatio="xMidYMid slice" clipPath={`url(#rlc-${id})`} style={{ filter: 'grayscale(1)' }} /> : <path d="M60 100S12 72 12 38a24 24 0 0 1 48-6 24 24 0 0 1 48 6c0 34-48 62-48 62z" fill="#ddd" />}
            <path d="M60 100S12 72 12 38a24 24 0 0 1 48-6 24 24 0 0 1 48 6c0 34-48 62-48 62z" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="1.2" />
        </svg>
    );
}

const Dress = () => (
    <svg viewBox="0 0 120 200" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M48 8c2 10 4 18 4 26M72 8c-2 10-4 18-4 26" /><path d="M46 34c6-4 22-4 28 0l-2 22H48z" /><path d="M48 56l-4 8h32l-4-8" />
        <path d="M44 64C30 110 14 150 6 194c30 4 78 4 108 0C106 150 90 110 76 64" /><path d="M60 66c-4 40-14 90-20 128M64 66c6 40 20 86 34 126" opacity=".55" />
    </svg>
);
const Suit = () => (
    <svg viewBox="0 0 120 200" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M44 10l16 22 16-22" /><path d="M54 18l6 12 6-12" /><path d="M44 10C30 14 24 22 22 34l-4 70 10 2 4-50" /><path d="M76 10c14 4 20 12 22 24l4 70-10 2-4-50" />
        <path d="M32 56l2 46h52l2-46" /><path d="M44 10l6 46 10 22 10-22 6-46" /><circle cx="60" cy="70" r="1.6" /><circle cx="60" cy="84" r="1.6" />
        <path d="M36 102l2 92h18l4-80 4 80h18l2-92" />
    </svg>
);

export default function RelicarioHero({ event, cfg, countdown, heroImageUrl, scrollToSection, onEditHero }: Props) {
    const t = useT();
    const root = useRef<HTMLElement>(null);
    const [playing, setPlaying] = useState(false);

    const name: string = (event?.title || '').replace(/^(mis\s+)?xv\s+(a[nñ]os\s+)?(de\s+)?/i, '').trim() || event?.title || '';
    const date = event?.date_time ? new Date(event.date_time) : null;
    const valid = !!date && !isNaN(date.getTime());
    const accent: string = cfg?.rl_accent || '#F2A7BE';
    const gallery: string[] = (cfg?.gallery_images || cfg?.galleryImages || cfg?.gallery || []).map(toUrl).filter(Boolean);
    const itinerary: any[] = Array.isArray(cfg?.itinerary) ? cfg.itinerary.filter((i: any) => i && (i.title || i.event)) : [];
    const palette: string[] = Array.isArray(cfg?.dress_palette) && cfg.dress_palette.length ? cfg.dress_palette : ['#6B6B6B', '#FFFFFF', '#F4B6C8'];
    const hasMusic = !!(cfg?.music_url || cfg?.musicUrl);
    const showCount = countdown && (countdown.days > 0 || countdown.hours > 0 || countdown.minutes > 0 || countdown.seconds > 0);
    const places = [
        cfg?.misa_name && { k: 'cer', icon: 'iglesia', label: t('ceremonia', 'Ceremonia'), time: cfg?.misa_time, name: cfg.misa_name, link: cfg?.misa_maps_link, light: true },
        event?.venue_name && { k: 'rec', icon: 'coctel', label: t('recepcion', 'Recepción'), time: cfg?.venue_time, name: event.venue_name, link: event?.maps_link },
    ].filter(Boolean) as any[];

    useEffect(() => {
        if (!hasMusic) return;
        const iv = window.setInterval(() => {
            const b = document.querySelector<HTMLButtonElement>('button[aria-label*="música de fondo"]');
            setPlaying(!!b && (b.getAttribute('aria-label') || '').startsWith('Pausar'));
        }, 600);
        return () => window.clearInterval(iv);
    }, [hasMusic]);
    const toggleMusic = () => document.querySelector<HTMLButtonElement>('button[aria-label*="música de fondo"]')?.click();

    useEffect(() => {
        const el = root.current; if (!el) return;
        const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && e.target.classList.add('is-in')), { threshold: 0.15 });
        el.querySelectorAll('.rl-reveal').forEach((s) => io.observe(s));
        return () => io.disconnect();
    }, [showCount, itinerary.length]);

    const fmtTime = (s?: string) => {
        if (!s) return '';
        const m = /^(\d{1,2}):(\d{2})$/.exec(s.trim());
        if (!m) return s;
        const h = +m[1]; return `${((h + 11) % 12) + 1}:${m[2]} ${h < 12 ? 'am' : 'pm'}`;
    };
    const iconFor = (txt: string, i: number) => (/ceremonia|misa/i.test(txt) ? 'iglesia' : /recepci/i.test(txt) ? 'copas' : /cena/i.test(txt) ? 'cubiertos' : pickIcon(txt, i));

    return (
        <section id="hero" ref={root} className="rl" style={{ ['--rl-accent' as any]: accent }}>
            {onEditHero && <button type="button" onClick={onEditHero} className="rl-edit" aria-label="Editar portada"><Edit2 className="h-4 w-4" /></button>}

            {/* Portada */}
            <div className="rl-cover">
                {heroImageUrl && <CoverPhoto src={heroImageUrl} alt={name} imgClassName="rl-cover-img" />}
                <div className="rl-cover-fade" />
                <h1 className="rl-name">{name}</h1>
                <div className="rl-cover-txt">
                    <p className="rl-mis"><T k="mis">Mis</T></p>
                    <p className="rl-xv"><T k="xv">XV</T></p>
                    {valid && <p className="rl-date">{format(date!, 'dd | MM | yy')}</p>}
                </div>
            </div>

            {/* Música */}
            {hasMusic && (
                <button type="button" className={`rl-code rl-reveal ${playing ? 'is-on' : ''}`} onClick={toggleMusic} aria-label={t('escuchar_mi_cancion', 'Escuchar mi canción')}>
                    <span className="rl-bars">{[3, 6, 4, 9, 5, 7, 3, 8, 5, 4].map((h, i) => <i key={i} style={{ height: h * 2 }} />)}</span>
                    <span className="rl-disc" />
                    <span className="rl-bars">{[5, 8, 4, 7, 3, 9, 6, 4, 7, 3].map((h, i) => <i key={i} style={{ height: h * 2 }} />)}</span>
                </button>
            )}

            {/* Save the date */}
            <div className="rl-std">
                <svg className="rl-line" viewBox="0 0 400 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 32C30 6 60 6 90 22s60 16 90 0 60-16 90 0 60 16 130-12" /></svg>
                <Bow />
                <Sparkle className="rl-spark--l" /><Sparkle className="rl-spark--r" />
                <p className="rl-script rl-reveal"><T k="save_the_date">Save the Date</T></p>
                {valid && (
                    <div className="rl-cal rl-reveal">
                        <div className="rl-cal-head"><span>{format(date!, 'MMMM', { locale: es })}</span><b>{format(date!, 'yyyy')}</b></div>
                        <div className="rl-cal-days">
                            {[-1, 0, 1].map((o) => {
                                const d = addDays(date!, o);
                                return (
                                    <div key={o} className={o === 0 ? 'is-day' : ''}>
                                        <span>{format(d, 'EEE', { locale: es }).replace('.', '')}</span>
                                        <b>{format(d, 'd')}</b>
                                        {o === 0 && <svg className="rl-cal-heart" viewBox="0 0 64 60" aria-hidden="true"><path d="M32 56S4 38 4 20a14 14 0 0 1 28-5 14 14 0 0 1 28 5c0 18-28 36-28 36z" /></svg>}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>

            {/* Relicario */}
            {(gallery[0] || gallery[1]) && (
                <div className="rl-locket rl-reveal">
                    <Sparkle className="rl-spark--a" /><Sparkle className="rl-spark--b" />
                    <span className="rl-chain" />
                    <div className="rl-locket-pair">
                        <HeartPhoto src={gallery[0] || ''} id="a" rot={-14} />
                        <HeartPhoto src={gallery[1] || gallery[0] || ''} id="b" rot={12} />
                    </div>
                </div>
            )}

            {/* Cuenta regresiva */}
            {showCount && (
                <div className="rl-dark rl-dark--count">
                    <Wave />
                    <div className="rl-dark-in rl-reveal">
                        <p className="rl-script rl-script--light"><T k="solo_faltan">Solo faltan</T></p>
                        <div className="rl-count">
                            {[{ v: countdown.days, l: t('dias', 'Días') }, { v: countdown.hours, l: t('horas', 'Horas') }, { v: countdown.minutes, l: t('minutos', 'Minutos') }, { v: countdown.seconds, l: t('segundos', 'Segundos') }].map((it, i) => (
                                <div key={i} className="rl-count-cell">
                                    {i > 0 && <i>:</i>}
                                    <div><b>{pad(it.v)}</b><span>{it.l}</span></div>
                                </div>
                            ))}
                        </div>
                        <p className="rl-script rl-script--light rl-script--sm"><T k="para_el_gran_dia">para el gran día</T></p>
                    </div>
                    <Wave flip />
                </div>
            )}

            {/* Lugares */}
            {places.length > 0 && (
                <div className="rl-places">
                    {places.map((p) => (
                        <div key={p.k} className={`rl-card rl-reveal ${p.light ? 'rl-card--light' : ''}`}>
                            <h2 className="rl-card-title">{p.label}</h2>
                            <div className="rl-card-body">
                                <i className="rl-card-ico">{ICONS[p.icon]}</i>
                                <div>
                                    <p className="rl-card-name">{p.name}</p>
                                    {p.time && <p className="rl-card-time">{fmtTime(p.time)}</p>}
                                </div>
                            </div>
                            {p.link && <a className="rl-card-btn" href={p.link} target="_blank" rel="noreferrer"><T k="ver_ubicacion">Ver ubicación</T></a>}
                            <Sparkle className="rl-spark--card" />
                        </div>
                    ))}
                </div>
            )}

            {/* Itinerario */}
            {itinerary.length > 0 && (
                <div className="rl-itin">
                    <p className="rl-script rl-script--grey rl-reveal"><T k="itinerario">Itinerario</T></p>
                    <Sparkle className="rl-spark--it" />
                    <div className="rl-time">
                        {itinerary.map((it, i) => (
                            <div key={i} className="rl-time-row rl-reveal">
                                <span className="rl-time-h">{fmtTime(it.time)}</span>
                                <span className="rl-time-line" />
                                <i className="rl-time-ico">{ICONS[iconFor(`${it.title || it.event || ''}`, i)]}</i>
                                <span className="rl-time-t">{it.title || it.event}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Dress code */}
            <div className="rl-dark rl-dark--dress">
                <Wave />
                <div className="rl-dark-in">
                    <Sparkle className="rl-spark--d1" />
                    <p className="rl-script rl-script--light rl-reveal"><T k="dress_code">Dress Code</T></p>
                    {event?.dress_code && <p className="rl-dress-kind rl-reveal">{event.dress_code}</p>}
                    <div className="rl-dress rl-reveal">
                        <p>{cfg?.dress_code_notes || t('texto_vestimenta', 'Se reserva el color negro, rosa y blanco para la quinceañera.')}</p>
                        <div className="rl-strokes">{palette.map((c, i) => <span key={i} style={{ background: c }} />)}</div>
                    </div>
                    <div className="rl-silhouettes rl-reveal"><Dress /><Suit /></div>
                    <Sparkle className="rl-spark--d2" />
                    <button type="button" className="rl-confirm" onClick={() => scrollToSection('rsvp')}><T k="confirmar_asistencia">Confirmar asistencia</T></button>
                </div>
                <Wave flip />
            </div>
        </section>
    );
}
