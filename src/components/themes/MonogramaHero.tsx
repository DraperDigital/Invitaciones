import { useEffect, useRef, useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Edit2 } from 'lucide-react';
import { ICONS, pickIcon } from './lineIcons';
import './Monograma.css';
import CoverPhoto from './CoverPhoto';
import { T, useT } from '../../lib/templateTexts';

/**
 * Plantilla "Monograma & Vinilo" (boda, Pro). Apertura de papel con relieve y lacre,
 * portada en blanco y negro con monograma, vinilo que gira con la música, cuenta regresiva,
 * nuestra historia, itinerario en línea de tiempo, vestimenta con paleta y hospedaje.
 * Varias capas se mueven con parallax (ver PARALLAX_BY_THEME.monograma).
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

/* Ramita de alcatraz dibujada a línea */
const Sprig = ({ className = '' }: { className?: string }) => (
    <svg className={className} viewBox="0 0 120 220" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M60 218C58 170 54 120 62 70" />
        <path d="M62 70c-14-6-26-22-26-44 14 4 26 14 30 30 4-18 14-30 30-34-2 22-14 40-34 48z" />
        <path d="M66 56c0 6-2 10-4 14" />
        <path d="M58 150c-14-10-30-12-44-6 10 12 26 16 44 12" />
        <path d="M60 120c14-14 32-18 48-12-10 14-28 18-48 16" />
        <path d="M24 146c10 2 20 4 32 8M98 110c-10 2-22 6-36 12" />
    </svg>
);

/* Monograma con corona de hojas */
function Monogram({ a, b, big }: { a: string; b: string; big?: boolean }) {
    const leaves = Array.from({ length: 22 });
    return (
        <div className={`mo-mono ${big ? 'mo-mono--big' : ''}`} aria-hidden="true">
            <svg viewBox="0 0 200 200" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round">
                <path d="M70 172a78 78 0 0 1 0-144M130 172a78 78 0 0 0 0-144" opacity=".7" />
                {leaves.map((_, i) => {
                    const side = i < 11 ? -1 : 1;
                    const k = i % 11;
                    const ang = (side < 0 ? 112 + k * 13.6 : 68 - k * 13.6) * Math.PI / 180;
                    const x = 100 + 78 * Math.cos(ang), y = 100 + 78 * Math.sin(ang);
                    const rot = (ang * 180) / Math.PI + (side < 0 ? 120 : 60);
                    return <ellipse key={i} cx={x} cy={y} rx="9" ry="3.6" transform={`rotate(${rot} ${x} ${y})`} />;
                })}
            </svg>
            <span className="mo-mono-a">{a}</span>
            <span className="mo-mono-b">{b}</span>
        </div>
    );
}

export default function MonogramaHero({ event, cfg, countdown, heroImageUrl, onEditHero }: Props) {
    const t = useT();
    const root = useRef<HTMLElement>(null);
    const [opened, setOpened] = useState(false);
    const [leaving, setLeaving] = useState(false);
    const [playing, setPlaying] = useState(false);

    const title: string = event?.title || '';
    const amp = title.indexOf('&');
    const nameA = amp > -1 ? title.slice(0, amp).trim() : title.trim();
    const nameB = amp > -1 ? title.slice(amp + 1).trim() : '';
    const iniA = (nameA[0] || '').toUpperCase();
    const iniB = (nameB[0] || '').toUpperCase();
    const surname: string = cfg?.couple_surname || '';
    const date = event?.date_time ? new Date(event.date_time) : null;
    const valid = !!date && !isNaN(date.getTime());
    const dateNum = valid ? format(date!, 'dd.MM.yyyy') : '';
    const dateLong = valid ? format(date!, "EEEE d 'de' MMMM, yyyy", { locale: es }) : '';

    const gallery: string[] = (cfg?.gallery_images || cfg?.galleryImages || cfg?.gallery || []).map(toUrl).filter(Boolean);
    const vinylImg = gallery[0] || heroImageUrl || '';
    const story = gallery.slice(1, 5);
    const band1 = gallery[5] || gallery[1] || '';
    const band2 = gallery[6] || gallery[2] || '';

    const itinerary: any[] = Array.isArray(cfg?.itinerary) ? cfg.itinerary.filter((i: any) => i && (i.title || i.event)) : [];
    const palette: string[] = Array.isArray(cfg?.dress_palette) && cfg.dress_palette.length ? cfg.dress_palette : ['#1C1C1C', '#6E6250', '#C9A86A', '#E9E1D3', '#FFFFFF'];
    const hotels: any[] = Array.isArray(cfg?.hotels) ? cfg.hotels.filter((h: any) => h?.name) : [];
    const hasMusic = !!(cfg?.music_url || cfg?.musicUrl);

    const showCount = countdown && (countdown.days > 0 || countdown.hours > 0 || countdown.minutes > 0 || countdown.seconds > 0);

    /* Apertura: bloquea el scroll hasta tocar el lacre (no en el editor) */
    useEffect(() => {
        if (onEditHero || opened) { document.documentElement.style.overflow = ''; return; }
        document.documentElement.style.overflow = 'hidden';
        return () => { document.documentElement.style.overflow = ''; };
    }, [opened, onEditHero]);

    const open = () => {
        if (leaving) return;
        setLeaving(true);
        window.setTimeout(() => { setOpened(true); window.scrollTo(0, 0); }, 1300);
    };

    /* Vinilo: usa el reproductor de música de la invitación */
    useEffect(() => {
        const btn = () => document.querySelector<HTMLButtonElement>('button[aria-label*="música de fondo"]');
        const iv = window.setInterval(() => {
            const b = btn();
            setPlaying(!!b && (b.getAttribute('aria-label') || '').startsWith('Pausar'));
        }, 500);
        return () => window.clearInterval(iv);
    }, []);
    const toggleMusic = () => document.querySelector<HTMLButtonElement>('button[aria-label*="música de fondo"]')?.click();

    useEffect(() => {
        const el = root.current; if (!el) return;
        const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && e.target.classList.add('is-in')), { threshold: 0.12 });
        el.querySelectorAll('.mo-reveal').forEach((s) => io.observe(s));
        return () => io.disconnect();
    }, [opened, showCount, itinerary.length, story.length]);

    const fmtTime = (t?: string) => (t ? (/[ap]\.?\s?m/i.test(t) ? t : `${t} h`) : '');

    return (
        <section id="hero" ref={root} className="mo">
            {onEditHero && <button type="button" onClick={onEditHero} className="mo-edit" aria-label="Editar portada"><Edit2 className="h-4 w-4" /></button>}

            {/* Apertura con relieve y lacre */}
            {!opened && !onEditHero && (
                <div className={`mo-open ${leaving ? 'is-leaving' : ''}`}>
                    <div className="mo-open-lace" aria-hidden="true" />
                    <div className="mo-open-txt">
                        <p className="mo-caps">Conoce a los futuros</p>
                        <p className="mo-open-sr">Sr. &amp; Sra.</p>
                        <p className="mo-script mo-open-sur">{surname || `${nameA}${nameB ? ' & ' + nameB : ''}`}</p>
                    </div>
                    <button type="button" className="mo-seal" onClick={open} aria-label="Abrir invitación">
                        <span className="mo-seal-in">{iniA}<i>&amp;</i>{iniB}</span>
                    </button>
                    <p className="mo-caps mo-open-hint">Toca el sello para abrir</p>
                </div>
            )}

            {/* Portada */}
            <div className="mo-cover">
                {heroImageUrl && <div className="mo-cover-bg"><CoverPhoto src={heroImageUrl} alt={title} /></div>}
                <div className="mo-cover-shade" />
                <div className="mo-cover-txt">
                    <Monogram a={iniA} b={iniB} big />
                    <p className="mo-script mo-cover-pre"><T k="estas_invitado_a_la_boda_de">Estás invitado a la boda de</T></p>
                    <h1 className="mo-cover-names"><span>{nameA}</span>{nameB && <><em>&amp;</em><span>{nameB}</span></>}</h1>
                    {dateNum && <p className="mo-caps mo-cover-date">{dateNum}</p>}
                </div>
                <div className="mo-tear" aria-hidden="true"><span className="mo-tear-g" /><span className="mo-tear-p" /></div>
            </div>

            {/* Vinilo y bienvenida */}
            <div className="mo-sec mo-sec--vinyl">
                <Sprig className="mo-sprig mo-sprig--l" />
                <div className={`mo-vinyl mo-reveal ${playing ? 'is-playing' : ''}`} onClick={hasMusic ? toggleMusic : undefined} role={hasMusic ? 'button' : undefined} aria-label={hasMusic ? 'Reproducir canción' : undefined}>
                    <div className="mo-vinyl-disc">{vinylImg && <img src={vinylImg} alt="" />}</div>
                    <div className="mo-vinyl-arm" />
                </div>
                {hasMusic && <p className="mo-caps mo-tap">{playing ? t("sonando", "Sonando") : t("toca_para_escuchar", "Toca para escuchar")}</p>}
                <p className="mo-body mo-reveal">{cfg?.welcome_message || t("gracias_por_ser_parte_de_los_capitulos_mas", "Gracias por ser parte de los capítulos más queridos de nuestra historia. Queremos que estés con nosotros el día que comienza el siguiente.")}</p>
                <p className="mo-caps mo-with"><T k="con_amor">Con amor,</T></p>
                <p className="mo-script mo-sign">{nameA}{nameB ? ` & ${nameB}` : ''}</p>

                {showCount && (
                    <div className="mo-count-wrap mo-reveal">
                        <p className="mo-caps"><T k="cuenta_regresiva">Cuenta regresiva</T></p>
                        <div className="mo-count">
                            {[{ v: countdown.days, l: t("dias", "días"), raw: true }, { v: countdown.hours, l: 'horas' }, { v: countdown.minutes, l: 'minutos' }, { v: countdown.seconds, l: 'segundos' }].map((it, i) => (
                                <div key={it.l} className="mo-count-cell">
                                    {i > 0 && <i>:</i>}
                                    <div><b>{it.raw ? Math.max(0, it.v || 0) : pad(it.v)}</b><span>{it.l}</span></div>
                                </div>
                            ))}
                        </div>
                        {dateLong && <p className="mo-body mo-soft">{dateLong}</p>}
                    </div>
                )}
            </div>

            {/* Nuestra historia */}
            {(story.length > 0 || cfg?.story_text) && (
                <div className="mo-sec mo-sec--story">
                    <h2 className="mo-h2 mo-reveal"><T k="nuestra_historia">Nuestra historia</T></h2>
                    {story.length > 0 && (
                        <div className="mo-polas">
                            {story.map((src, i) => (
                                <figure key={i} className={`mo-pola mo-pola--${i + 1}`}><img src={src} alt="" loading="lazy" /></figure>
                            ))}
                        </div>
                    )}
                    <p className="mo-body mo-reveal">{cfg?.story_text || t("lo_que_empezo_como_una_coincidencia_se_vol", "Lo que empezó como una coincidencia se volvió nuestra forma favorita de vivir: risas, viajes y un millón de momentos pequeños que hoy nos traen hasta aquí.")}</p>
                    <Sprig className="mo-sprig mo-sprig--r" />
                </div>
            )}

            {band1 && <div className="mo-band"><img src={band1} alt="" loading="lazy" /></div>}

            {/* Itinerario */}
            {itinerary.length > 0 && (
                <div className="mo-sec">
                    <h2 className="mo-h2 mo-reveal"><T k="itinerario">Itinerario</T></h2>
                    <div className="mo-time">
                        {itinerary.map((it, i) => (
                            <div key={i} className={`mo-time-item mo-reveal ${i % 2 ? 'is-r' : ''}`}>
                                <i className="mo-time-ico">{ICONS[pickIcon(`${it.title || it.event || ''} ${it.description || ''}`, i)]}</i>
                                <div className="mo-time-txt">
                                    {it.time && <b>{fmtTime(it.time)}</b>}
                                    <span>{it.title || it.event}</span>
                                    {it.description && <small>{it.description}</small>}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Vestimenta */}
            {(cfg?.dress_code_notes || event?.dress_code) && (
                <div className="mo-sec mo-sec--dress">
                    <h2 className="mo-h2 mo-reveal"><T k="codigo_de_vestimenta">Código de vestimenta</T></h2>
                    {event?.dress_code && <p className="mo-caps mo-dress-kind">{event.dress_code}</p>}
                    {cfg?.dress_code_notes && <p className="mo-body mo-reveal">{cfg.dress_code_notes}</p>}
                    <div className="mo-swatches mo-reveal">{palette.map((c) => <span key={c} style={{ background: c }} />)}</div>
                </div>
            )}

            {band2 && <div className="mo-band mo-band--2"><img src={band2} alt="" loading="lazy" /></div>}

            {/* Hospedaje */}
            {hotels.length > 0 && (
                <div className="mo-sec">
                    <h2 className="mo-h2 mo-reveal"><T k="hospedaje">Hospedaje</T></h2>
                    <p className="mo-body mo-reveal">{cfg?.hotels_text || t("para_que_disfrutes_sin_prisa_reservamos_ta", "Para que disfrutes sin prisa, reservamos tarifas especiales cerca del lugar.")}</p>
                    {hotels.map((h, i) => (
                        <div key={i} className="mo-hotel mo-reveal">
                            <p className="mo-script mo-hotel-name">{h.name}</p>
                            {h.address && <p className="mo-body mo-soft">{h.address}</p>}
                            {h.description && <p className="mo-body mo-soft">{h.description}</p>}
                            {h.code && <p className="mo-caps"><T k="codigo">Código:</T> {h.code}</p>}
                        </div>
                    ))}
                </div>
            )}
        </section>
    );
}
