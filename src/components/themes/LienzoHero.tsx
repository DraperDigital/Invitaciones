import { useEffect, useRef } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Edit2 } from 'lucide-react';
import { T, useT } from '../../lib/templateTexts';
import './Lienzo.css';

/**
 * Plantilla "Lienzo" (boda, plan Clásica). Editorial en blanco: fotos en blanco y negro con
 * esquinas redondeadas y desfasadas, monograma grande, nombres en manuscrita, palabras en
 * vertical junto a las fotos, cuenta regresiva fina, lugar, programa del día, paleta de
 * vestimenta y llamado a confirmar.
 * Fotos: portada = foto principal; galería 1–6 en este orden: historia, boda, lugar,
 * programa, detalles, confirmación.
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

export default function LienzoHero({ event, cfg, countdown, heroImageUrl, scrollToSection, onEditHero }: Props) {
    const t = useT();
    const root = useRef<HTMLElement>(null);

    const title: string = event?.title || '';
    const parts = title.split(/\s+(?:&|y|Y)\s+/);
    const nameA = (parts[0] || title).trim();
    const nameB = parts.length > 1 ? parts.slice(1).join(' & ').trim() : '';
    const iniA = (nameA[0] || '').toUpperCase();
    const iniB = (nameB[0] || '').toUpperCase();
    const date = event?.date_time ? new Date(event.date_time) : null;
    const valid = !!date && !isNaN(date.getTime());

    const gallery: string[] = (cfg?.gallery_images || cfg?.galleryImages || cfg?.gallery || []).map(toUrl).filter(Boolean);
    const [pStory, pWed, pPlace, pProgram, pDetails, pRsvp] = [0, 1, 2, 3, 4, 5].map((i) => gallery[i] || '');

    const itinerary: any[] = Array.isArray(cfg?.itinerary) ? cfg.itinerary.filter((i: any) => i && (i.title || i.event)) : [];
    const palette: string[] = Array.isArray(cfg?.dress_palette) && cfg.dress_palette.length ? cfg.dress_palette : ['#E6DCD2', '#F3DCDC', '#8FA878', '#5B3A2C'];
    const showCount = countdown && (countdown.days > 0 || countdown.hours > 0 || countdown.minutes > 0 || countdown.seconds > 0);
    const places = [
        cfg?.misa_name && { k: 'cer', label: t('ceremonia', 'Ceremonia'), time: cfg?.misa_time, name: cfg.misa_name, address: cfg?.misa_address, link: cfg?.misa_maps_link },
        event?.venue_name && { k: 'rec', label: t('recepcion', 'Recepción'), time: cfg?.venue_time, name: event.venue_name, address: event?.venue_address, link: event?.maps_link },
    ].filter(Boolean) as any[];

    useEffect(() => {
        const el = root.current; if (!el) return;
        const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && e.target.classList.add('is-in')), { threshold: 0.15 });
        el.querySelectorAll('.li-reveal').forEach((s) => io.observe(s));
        return () => io.disconnect();
    }, [showCount, itinerary.length, places.length]);

    return (
        <section id="hero" ref={root} className="li">
            {onEditHero && <button type="button" onClick={onEditHero} className="li-edit" aria-label="Editar portada"><Edit2 className="h-4 w-4" /></button>}

            {/* Portada */}
            <div className="li-cover">
                <div className="li-cover-photo li-reveal">{heroImageUrl && <img src={heroImageUrl} alt={title} />}</div>
                <div className="li-mono li-reveal" aria-hidden="true"><span>{iniA}</span><span>{iniB}</span></div>
                <h1 className="li-names li-reveal">
                    <span className="li-names-b">{nameB}</span>
                    <span className="li-names-a">{nameA}{nameB && <em>&amp;</em>}</span>
                </h1>
            </div>

            <div className="li-welcome li-reveal">
                <p className="li-lead"><T k="queridos_familiares_y_amigos">Queridos familiares y amigos</T></p>
                <p className="li-small">{cfg?.welcome_message || t('invitacion_texto', 'Los invitamos a compartir con nosotros un día muy especial: el día de nuestra boda.')}</p>
                {valid && <p className="li-small"><T k="la_celebracion_sera_el">La celebración será el</T> {format(date!, 'dd.MM.yyyy')}</p>}
            </div>

            {/* Historia y boda */}
            {(pStory || pWed) && (
                <div className="li-duo">
                    {pStory && (
                        <div className="li-row li-row--r li-reveal">
                            <span className="li-vert"><T k="nuestra_historia">Nuestra historia</T></span>
                            <div className="li-photo li-photo--story"><img src={pStory} alt="" loading="lazy" /></div>
                        </div>
                    )}
                    {pWed && (
                        <div className="li-row li-reveal">
                            <div className="li-photo li-photo--wed"><img src={pWed} alt="" loading="lazy" /></div>
                            <span className="li-vert li-vert--r"><T k="nuestra_boda">Nuestra boda</T></span>
                        </div>
                    )}
                </div>
            )}

            {/* Cuenta regresiva */}
            {showCount && (
                <div className="li-count-wrap li-reveal">
                    <p className="li-small"><T k="para_nuestra_celebracion_falta_muy_poco">Para nuestra celebración falta muy poco</T></p>
                    <div className="li-count">
                        {[{ v: countdown.days, l: t('dias', 'días'), raw: true }, { v: countdown.hours, l: t('horas', 'horas') }, { v: countdown.minutes, l: t('minutos', 'minutos') }, { v: countdown.seconds, l: t('segundos', 'segundos') }].map((it, i) => (
                            <div key={i} className="li-count-cell">
                                {i > 0 && <i>:</i>}
                                <div><b>{it.raw ? Math.max(0, it.v || 0) : pad(it.v)}</b><span>{it.l}</span></div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Lugar */}
            {places.length > 0 && (
                <div className="li-sec li-reveal">
                    <h2 className="li-h2"><T k="lugar_del_evento">Lugar del evento</T></h2>
                    <div className="li-place">
                        <div className="li-place-txt">
                            {places.map((p) => (
                                <div key={p.k} className="li-place-item">
                                    <p className="li-caps">{p.label}{p.time ? ` · ${p.time}` : ''}</p>
                                    <p className="li-small li-strong">{p.name}</p>
                                    {p.address && <p className="li-small">{p.address}</p>}
                                    {p.link && <a className="li-link" href={p.link} target="_blank" rel="noreferrer"><T k="como_llegar">Cómo llegar</T></a>}
                                </div>
                            ))}
                        </div>
                        {pPlace && <div className="li-photo li-photo--place"><img src={pPlace} alt="" loading="lazy" /></div>}
                    </div>
                </div>
            )}

            {/* Programa del día */}
            {itinerary.length > 0 && (
                <div className="li-program li-reveal">
                    <div className="li-banner">
                        {pProgram && <img src={pProgram} alt="" loading="lazy" />}
                        <h2 className="li-banner-title"><T k="programa_del_dia">Programa del día</T></h2>
                    </div>
                    <div className="li-sched">
                        {itinerary.map((it, i) => (
                            <div key={i} className="li-sched-row">
                                <b>{it.time || ''}</b>
                                <span className="li-dash" />
                                <span>{it.title || it.event}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Detalles: vestimenta */}
            <div className="li-sec li-reveal">
                <h2 className="li-h2"><T k="detalles">Detalles</T></h2>
                <div className="li-details">
                    {pDetails && <div className="li-photo li-photo--details"><img src={pDetails} alt="" loading="lazy" /></div>}
                    <div className="li-pills">{palette.map((c, i) => <span key={i} style={{ background: c }} />)}</div>
                </div>
                <p className="li-small li-details-txt">{cfg?.dress_code_notes || t('texto_vestimenta', 'Te agradeceremos que, al elegir tu atuendo, tomes en cuenta la paleta de colores de nuestra boda.')}</p>
            </div>

            {/* Confirmación */}
            <div className="li-rsvp li-reveal">
                {pRsvp && <div className="li-banner li-banner--soft"><img src={pRsvp} alt="" loading="lazy" /></div>}
                <p className="li-small">
                    <T k="confirma_texto">Te pedimos confirmar tu asistencia</T>
                    {cfg?.rsvp_deadline || event?.rsvp_deadline ? <> <T k="antes_del">antes del</T> {(() => { const d = new Date(cfg?.rsvp_deadline || event?.rsvp_deadline); return isNaN(d.getTime()) ? '' : format(d, "d 'de' MMMM", { locale: es }); })()}</> : null}
                    <T k="confirma_texto_2">, llenando el formulario de abajo.</T>
                </p>
                <button type="button" className="li-btn" onClick={() => scrollToSection('rsvp')}><T k="confirmar">Confirmar</T></button>
                <p className="li-bye"><T k="nos_vemos">¡Nos vemos!</T></p>
            </div>
        </section>
    );
}
