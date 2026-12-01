import { useEffect, useRef } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Edit2 } from 'lucide-react';
import './Memorias.css';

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

/* Íconos de línea estilo dibujo a mano */
const S = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
const ICONS: Record<string, JSX.Element> = {
    iglesia: <svg viewBox="0 0 64 64" {...S}><path d="M32 6v10M28 10h8" /><path d="M20 30l12-12 12 12" /><path d="M22 28v26h20V28" /><path d="M29 54V44a3 3 0 0 1 6 0v10" /><path d="M10 54V40l12-8M54 54V40l-12-8" /><path d="M14 46h4M46 46h4M6 54h52" /><circle cx="32" cy="34" r="3" /></svg>,
    copas: <svg viewBox="0 0 64 64" {...S}><path d="M14 12h14l-1 12a6 6 0 0 1-12 0z" /><path d="M21 30v16M15 46h12" /><path d="M36 14l13-4 3 12a6 6 0 0 1-11 4z" /><path d="M46 28l4 15M44 44l11-3" /><path d="M30 6l2-3M34 8l3-2M28 4V1" /><path d="M16 18h10M38 17l10-3" /></svg>,
    anillos: <svg viewBox="0 0 64 64" {...S}><circle cx="25" cy="38" r="13" /><circle cx="25" cy="38" r="10" /><circle cx="40" cy="38" r="13" /><circle cx="40" cy="38" r="10" /><path d="M36 22l4-6 4 6-4 3z" /><path d="M48 12l2-3M52 16l3-1M30 14l-2-3" /></svg>,
    plato: <svg viewBox="0 0 64 64" {...S}><circle cx="32" cy="34" r="16" /><circle cx="32" cy="34" r="10" /><path d="M8 16v12a3 3 0 0 0 6 0V16M11 16v40" /><path d="M54 16c-4 4-4 14 0 16v24" /></svg>,
    disco: <svg viewBox="0 0 64 64" {...S}><path d="M32 4v12" /><circle cx="32" cy="36" r="18" /><path d="M14 36h36M17 27h30M17 45h30M32 18v36" /><path d="M24 20c-4 10-4 22 0 32M40 20c4 10 4 22 0 32" /><path d="M52 12l1-3M56 16l3-1M10 14l-2-3" /></svg>,
    ubicacion: <svg viewBox="0 0 64 64" {...S}><path d="M32 56s-16-16-16-30a16 16 0 0 1 32 0c0 14-16 30-16 30z" /><path d="M32 20c-2-3-7-2-7 2 0 4 7 8 7 8s7-4 7-8c0-4-5-5-7-2z" /><path d="M20 58h24" /></svg>,
    pastel: <svg viewBox="0 0 64 64" {...S}><path d="M14 54V40h36v14M10 54h44" /><path d="M18 40V28h28v12" /><path d="M14 46c4 3 8 3 12 0s8-3 12 0 8 3 12 0M18 33c4 3 8 3 12 0s8-3 12 0" /><path d="M32 28v-8M32 14c-2 2-2 4 0 6 2-2 2-4 0-6z" /></svg>,
    camara: <svg viewBox="0 0 64 64" {...S}><rect x="8" y="16" width="32" height="38" rx="2" transform="rotate(-8 24 35)" /><rect x="26" y="12" width="32" height="38" rx="2" transform="rotate(8 42 31)" /><path d="M42 26c-2-3-7-2-7 2 0 4 7 8 7 8s7-4 7-8c0-4-5-5-7-2z" /></svg>,
    musica: <svg viewBox="0 0 64 64" {...S}><path d="M22 44V16l26-6v28" /><circle cx="17" cy="44" r="5" /><circle cx="43" cy="38" r="5" /><path d="M22 24l26-6" /><path d="M52 50l3 3M10 26l-3-2M56 22l3-2" /></svg>,
    llegada: <svg viewBox="0 0 64 64" {...S}><path d="M10 54h44M14 54V22h36v32" /><path d="M10 22l22-14 22 14" /><path d="M27 54V38h10v16" /><path d="M20 30h4M40 30h4" /></svg>,
};

const pickIcon = (txt: string, idx: number) => {
    const t = txt.toLowerCase();
    if (/pastel|torta/.test(t)) return 'pastel';
    if (/ceremonia|misa|iglesia|capilla|civil|votos/.test(t)) return 'anillos';
    if (/brindis|c[oó]ctel|bebida|champ/.test(t)) return 'copas';
    if (/cena|plato|banquete|comida|men[uú]/.test(t)) return 'plato';
    if (/fiesta|baile|vals|m[uú]sica|dj|pista/.test(t)) return 'disco';
    if (/llegada|recepci[oó]n|bienvenida|lugar|ubicaci/.test(t)) return 'ubicacion';
    return ['ubicacion', 'anillos', 'copas', 'plato', 'disco'][idx % 5];
};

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
        cfg?.misa_name && { key: 'cer', icon: 'iglesia', label: cfg?.misa_label || 'Ceremonia', time: cfg?.misa_time, name: cfg.misa_name, address: cfg?.misa_address, link: cfg?.misa_maps_link },
        event?.venue_name && { key: 'fie', icon: 'copas', label: cfg?.venue_label || (cfg?.misa_name ? 'Fiesta' : 'Celebración'), time: cfg?.venue_time, name: event.venue_name, address: event?.venue_address, link: event?.maps_link },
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
                {heroImageUrl && <img className="mm-cover-img" src={heroImageUrl} alt={title} />}
                <div className="mm-cover-shade" />
                <div className="mm-cover-txt">
                    <p className="mm-caps">Nos casamos</p>
                    <h1 className="mm-names">{nameA}{nameB && <> &amp; {nameB}</>}</h1>
                    {dateNum && <p className="mm-caps mm-cover-date">{dateNum}</p>}
                </div>
                <Tear pos="bottom" />
            </div>

            {/* Cuenta regresiva y fecha */}
            <div className="mm-sec">
                {showCount && (
                    <div className="mm-reveal">
                        <p className="mm-faltan">Faltan:</p>
                        <div className="mm-count">
                            {[{ v: countdown.days, l: 'días' }, { v: countdown.hours, l: 'horas' }, { v: countdown.minutes, l: 'minutos' }, { v: countdown.seconds, l: 'segundos' }].map((it) => (
                                <div key={it.l}><b>{Math.max(0, it.v || 0)}</b><span>{it.l}</span></div>
                            ))}
                        </div>
                    </div>
                )}
                <p className="mm-intro mm-reveal">{cfg?.welcome_quote || 'Te esperamos para celebrar nuestra boda'}</p>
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
                        {p.link && <a className="mm-btn" href={p.link} target="_blank" rel="noreferrer">Cómo llegar</a>}
                    </div>
                ))}
            </div>

            {photo2 && <Photo src={photo2} />}

            {/* Itinerario */}
            {itinerary.length > 0 && (
                <div className="mm-sec">
                    <h3 className="mm-h3 mm-reveal">Itinerario</h3>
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
                            <h3 className="mm-h3">Instagram</h3>
                            <p className="mm-txt">{cfg?.instagram_text || 'No queremos perdernos nada: síguenos y etiqueta tus fotos para revivir cada momento.'}</p>
                            <a className="mm-btn" href={`https://instagram.com/${igHandle.replace(/^#/, 'explore/tags/')}`} target="_blank" rel="noreferrer">{instagram.startsWith('#') ? instagram : `@${igHandle}`}</a>
                        </div>
                    )}
                    {playlist && (
                        <div className="mm-place mm-reveal">
                            <i className="mm-ico">{ICONS.musica}</i>
                            <h3 className="mm-h3">Playlist</h3>
                            <p className="mm-txt">{cfg?.playlist_text || 'La fiesta la haces tú: ayúdanos con la música y recomiéndanos esa canción que no puede faltar.'}</p>
                            <a className="mm-btn" href={playlist} target="_blank" rel="noreferrer">Sugerir canción</a>
                        </div>
                    )}
                </div>
            )}

            {photo4 && <Photo src={photo4} />}

        </section>
    );
}
