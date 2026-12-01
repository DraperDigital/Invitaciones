import { useEffect, useRef } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Edit2 } from 'lucide-react';
import './Memorias.css';
import CoverPhoto from './CoverPhoto';
import { ICONS, pickIcon } from './lineIcons';
import { T, useT } from '../../lib/templateTexts';

/**
 * Plantilla "Memorias" (boda, Pro). Fotos de la pareja en blanco y negro con bordes de
 * papel rasgado, cuenta regresiva, ceremonia y fiesta con íconos de línea, itinerario
 * ilustrado, Instagram y playlist.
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

function Tear({ pos }: { pos: 'bottom' | 'top' }) {
    return (
        <div className={`mm-tear mm-tear--${pos}`} aria-hidden="true">
            <span className="mm-tear-gris" />
            <span className="mm-tear-papel" />
        </div>
    );
}

function Photo({ src, tall }: { src: string; tall?: boolean }) {
    return (
        <div className={`mm-photo ${tall ? 'mm-photo--tall' : ''}`}>
            <Tear pos="top" />
            <img src={src} alt="" loading="lazy" />
            <Tear pos="bottom" />
        </div>
    );
}

export default function MemoriasHero({ event, cfg, countdown, heroImageUrl, onEditHero }: Props) {
    const t = useT();
    const root = useRef<HTMLElement>(null);

    const title: string = event?.title || '';
    const amp = title.indexOf('&');
    const nameA = amp > -1 ? title.slice(0, amp).trim() : title.trim();
    const nameB = amp > -1 ? title.slice(amp + 1).trim() : '';
    const date = event?.date_time ? new Date(event.date_time) : null;
    const valid = !!date && !isNaN(date.getTime());
    const dateNum = valid ? format(date!, 'dd.MM.yyyy') : '';
    const weekday = valid ? format(date!, 'EEEE', { locale: es }) : '';
    const day = valid ? format(date!, 'd') : '';
    const month = valid ? format(date!, 'MMMM', { locale: es }) : '';

    const gallery: string[] = (cfg?.gallery_images || cfg?.galleryImages || cfg?.gallery || []).map(toUrl).filter(Boolean);
    const photo2 = gallery[0] || '';
    const photo3 = gallery[1] || '';
    const photo4 = gallery[2] || '';

    const places = [
        cfg?.misa_name && { key: 'cer', icon: 'iglesia', label: cfg?.misa_label || t("ceremonia", "Ceremonia"), time: cfg?.misa_time, name: cfg.misa_name, address: cfg?.misa_address, link: cfg?.misa_maps_link },
        event?.venue_name && { key: 'fie', icon: 'copas', label: cfg?.venue_label || (cfg?.misa_name ? t("fiesta", "Fiesta") : t("celebracion", "Celebración")), time: cfg?.venue_time, name: event.venue_name, address: event?.venue_address, link: event?.maps_link },
    ].filter(Boolean) as any[];

    const itinerary: any[] = Array.isArray(cfg?.itinerary) ? cfg.itinerary.filter((i: any) => i && (i.title || i.event)) : [];
    const instagram: string = (cfg?.instagram || cfg?.hashtag || '').trim();
    const igHandle = instagram.replace(/^@/, '');
    const playlist: string = (cfg?.playlist_url || cfg?.playlist || '').trim();

    const showCount = countdown && (countdown.days > 0 || countdown.hours > 0 || countdown.minutes > 0 || countdown.seconds > 0);

    useEffect(() => {
        const el = root.current; if (!el) return;
        const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && e.target.classList.add('is-in')), { threshold: 0.15 });
        el.querySelectorAll('.mm-reveal').forEach((s) => io.observe(s));
        return () => io.disconnect();
    }, [showCount, itinerary.length, places.length]);

    const fmtTime = (t?: string) => (t ? (/[ap]\.?\s?m/i.test(t) ? t : `${t} h`) : '');

    return (
        <section id="hero" ref={root} className="mm">
            {onEditHero && <button type="button" onClick={onEditHero} className="mm-edit" aria-label="Editar portada"><Edit2 className="h-4 w-4" /></button>}

            {/* Portada */}
            <div className="mm-cover">
                {heroImageUrl && <CoverPhoto src={heroImageUrl} alt={title} imgClassName="mm-cover-img" />}
                <div className="mm-cover-shade" />
                <div className="mm-cover-txt">
                    <p className="mm-caps"><T k="nos_casamos">Nos casamos</T></p>
                    <h1 className="mm-names">{nameA}{nameB && <> &amp; {nameB}</>}</h1>
                    {dateNum && <p className="mm-caps mm-cover-date">{dateNum}</p>}
                </div>
                <Tear pos="bottom" />
            </div>

            {/* Cuenta regresiva y fecha */}
            <div className="mm-sec">
                {showCount && (
                    <div className="mm-reveal">
                        <p className="mm-faltan"><T k="faltan">Faltan:</T></p>
                        <div className="mm-count">
                            {[{ v: countdown.days, l: t("dias", "días") }, { v: countdown.hours, l: 'horas' }, { v: countdown.minutes, l: 'minutos' }, { v: countdown.seconds, l: 'segundos' }].map((it) => (
                                <div key={it.l}><b>{Math.max(0, it.v || 0)}</b><span>{it.l}</span></div>
                            ))}
                        </div>
                    </div>
                )}
                <p className="mm-intro mm-reveal">{cfg?.welcome_quote || t("te_esperamos_para_celebrar_nuestra_boda", "Te esperamos para celebrar nuestra boda")}</p>
                {valid && (
                    <div className="mm-date mm-reveal">
                        <span>{weekday}</span><b>{day}</b><span>{month}</span>
                    </div>
                )}

                {places.map((p) => (
                    <div key={p.key} className="mm-place mm-reveal">
                        <i className="mm-ico">{ICONS[p.icon]}</i>
                        <h3 className="mm-h3">{p.label}</h3>
                        <p className="mm-txt">{[fmtTime(p.time), p.name].filter(Boolean).join(' · ')}</p>
                        {p.address && <p className="mm-txt mm-soft">{p.address}</p>}
                        {p.link && <a className="mm-btn" href={p.link} target="_blank" rel="noreferrer"><T k="como_llegar">Cómo llegar</T></a>}
                    </div>
                ))}
            </div>

            {photo2 && <Photo src={photo2} />}

            {/* Itinerario */}
            {itinerary.length > 0 && (
                <div className="mm-sec">
                    <h3 className="mm-h3 mm-reveal"><T k="itinerario">Itinerario</T></h3>
                    <div className="mm-itin">
                        {itinerary.map((it, i) => (
                            <div key={i} className="mm-itin-item mm-reveal">
                                <i className="mm-ico mm-ico--sm">{ICONS[pickIcon(`${it.title || it.event || ''} ${it.description || ''}`, i)]}</i>
                                {it.time && <p className="mm-txt mm-itin-time">{fmtTime(it.time)}</p>}
                                <p className="mm-txt">{it.title || it.event}</p>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {photo3 && <Photo src={photo3} tall />}

            {/* Instagram y playlist */}
            {(igHandle || playlist) && (
                <div className="mm-sec">
                    {igHandle && (
                        <div className="mm-place mm-reveal">
                            <i className="mm-ico">{ICONS.camara}</i>
                            <h3 className="mm-h3"><T k="instagram">Instagram</T></h3>
                            <p className="mm-txt">{cfg?.instagram_text || t("no_queremos_perdernos_nada_siguenos_y_etiq", "No queremos perdernos nada: síguenos y etiqueta tus fotos para revivir cada momento.")}</p>
                            <a className="mm-btn" href={`https://instagram.com/${igHandle.replace(/^#/, 'explore/tags/')}`} target="_blank" rel="noreferrer">{instagram.startsWith('#') ? instagram : `@${igHandle}`}</a>
                        </div>
                    )}
                    {playlist && (
                        <div className="mm-place mm-reveal">
                            <i className="mm-ico">{ICONS.musica}</i>
                            <h3 className="mm-h3"><T k="playlist">Playlist</T></h3>
                            <p className="mm-txt">{cfg?.playlist_text || t("la_fiesta_la_haces_tu_ayudanos_con_la_musi", "La fiesta la haces tú: ayúdanos con la música y recomiéndanos esa canción que no puede faltar.")}</p>
                            <a className="mm-btn" href={playlist} target="_blank" rel="noreferrer"><T k="sugerir_cancion">Sugerir canción</T></a>
                        </div>
                    )}
                </div>
            )}

            {photo4 && <Photo src={photo4} />}

        </section>
    );
}
