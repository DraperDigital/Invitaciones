import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Edit2 } from 'lucide-react';
import { getHeroBackgroundStyle } from '../../lib/heroImagePosition';
import './ClassicPremium.css';
import CoverPhoto from './CoverPhoto';
import { T, useT } from '../../lib/templateTexts';

/**
 * Clásica Atemporal Premium — negro y oro.
 * Portada a pantalla completa con parallax, polvo dorado, marco art déco, monograma con laureles,
 * nombres en oro con brillo, cuenta regresiva en placas y botón de música.
 * Las secciones de abajo se visten en ClassicPremium.css (texturas, ornamentos y tarjetas).
 */

interface Props {
    event: any;
    cfg: any;
    countdown: any;
    labels: any;
    heroImageUrl: string | null;
    scrollToSection: (id: string) => void;
    onEditHero?: () => void;
}

/* Polvo dorado: posiciones fijas (sin aleatorio en cada render) */
const DUST = Array.from({ length: 26 }, (_, i) => ({
    left: (i * 37) % 100,
    delay: (i * 0.73) % 9,
    dur: 9 + ((i * 1.7) % 7),
    size: 2 + (i % 3),
}));

const Corner = ({ className }: { className: string }) => (
    <svg className={className} viewBox="0 0 80 80" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden="true">
        <path d="M2 78V2h76" />
        <path d="M8 78V8h70" opacity=".55" />
        <path d="M2 22c10 0 20-10 20-20M14 2l6 6-6 6-6-6z" />
    </svg>
);

const Laurel = () => (
    <svg className="cp-laurel" viewBox="0 0 220 120" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" aria-hidden="true">
        <path d="M110 112C70 110 40 84 34 40" />
        <path d="M110 112c40-2 70-28 76-72" />
        {Array.from({ length: 7 }).map((_, i) => {
            const t = i / 7;
            const xl = 34 + t * 60, yl = 40 + Math.pow(t, 0.8) * 66;
            const xr = 220 - xl;
            return (
                <g key={i}>
                    <ellipse cx={xl} cy={yl} rx="9" ry="3.4" transform={`rotate(${-60 + t * 70} ${xl} ${yl})`} />
                    <ellipse cx={xr} cy={yl} rx="9" ry="3.4" transform={`rotate(${60 - t * 70} ${xr} ${yl})`} />
                </g>
            );
        })}
    </svg>
);

export default function ClassicEleganceProHero({ event, cfg, countdown, heroImageUrl, scrollToSection, onEditHero }: Props) {
    const t = useT();
    const eventDate = new Date(event?.date_time || Date.now());
    const valid = !isNaN(eventDate.getTime());
    const title: string = event?.title || t("eleanor_william", "Eleanor & William");
    const parts = title.split(/\s+(?:&|y|Y|e|E)\s+/);
    const nameA = (parts[0] || title).trim();
    const nameB = parts.length > 1 ? parts.slice(1).join(' & ').trim() : '';
    const iniA = (nameA[0] || '').toUpperCase();
    const iniB = (nameB[0] || '').toUpperCase();
    const logo = cfg.decorative_image_url || cfg.decorativeImage;
    const hasMusic = !!(cfg.music_url || cfg.musicUrl);
    const [playing, setPlaying] = useState(false);

    useEffect(() => {
        if (!hasMusic) return;
        const iv = window.setInterval(() => {
            const b = document.querySelector<HTMLButtonElement>('button[aria-label*="música de fondo"]');
            setPlaying(!!b && (b.getAttribute('aria-label') || '').startsWith('Pausar'));
        }, 600);
        return () => window.clearInterval(iv);
    }, [hasMusic]);
    const toggleMusic = () => document.querySelector<HTMLButtonElement>('button[aria-label*="música de fondo"]')?.click();

    const showCount = cfg.showCountdown !== false && countdown && (countdown.days > 0 || countdown.hours > 0 || countdown.minutes > 0 || countdown.seconds > 0);

    return (
        <section id="hero" className="cp-hero select-none">
            {onEditHero && <button type="button" onClick={onEditHero} className="cp-edit" aria-label="Editar portada"><Edit2 className="h-4 w-4" /></button>}

            <div className="cp-bg">
                {heroImageUrl
                    ? <CoverPhoto className="cp-bg-img" src={heroImageUrl} alt={title} position={getHeroBackgroundStyle(cfg, heroImageUrl).backgroundPosition as string} />
                    : <div className="cp-bg-img" style={{ background: 'linear-gradient(135deg,#141414,#1a1208 50%,#0a0a0a)' }} />}
            </div>
            <div className="cp-shade" />
            <div className="cp-dust" aria-hidden="true">
                {DUST.map((d, i) => <i key={i} style={{ left: `${d.left}%`, animationDelay: `${d.delay}s`, animationDuration: `${d.dur}s`, width: d.size, height: d.size }} />)}
            </div>

            <div className="cp-frame" aria-hidden="true">
                <Corner className="cp-corner cp-corner--tl" /><Corner className="cp-corner cp-corner--tr" />
                <Corner className="cp-corner cp-corner--bl" /><Corner className="cp-corner cp-corner--br" />
            </div>

            <header className="cp-top">
                {logo ? <img src={logo} alt="Monograma" className="cp-logo" /> : (
                    <div className="cp-crest">
                        <Laurel />
                        <span className="cp-crest-ini">{iniA}<em>&amp;</em>{iniB}</span>
                    </div>
                )}
            </header>

            <div className="cp-content">
                <p className="cp-kicker">{cfg.subtitle || t("nuestra_boda", "Nuestra boda")}</p>
                <h1 className="cp-names">
                    <span className="cp-foil">{nameA}</span>
                    {nameB && <span className="cp-amp">&amp;</span>}
                    {nameB && <span className="cp-foil">{nameB}</span>}
                </h1>
                <div className="cp-date">
                    <span className="cp-rule" />
                    <span>{valid ? format(eventDate, "dd · MMMM · yyyy", { locale: es }).toUpperCase() : ''}</span>
                    <span className="cp-rule" />
                </div>
                {event?.venue_name && <p className="cp-venue">{event.venue_name}</p>}

                {showCount && (
                    <div className="cp-count">
                        {[{ l: t("dias", "Días"), v: countdown.days }, { l: t("horas", "Horas"), v: countdown.hours }, { l: t("min", "Min"), v: countdown.minutes }, { l: t("seg", "Seg"), v: countdown.seconds }].map((it) => (
                            <div key={it.l} className="cp-plate">
                                <b>{String(Math.max(0, it.v || 0)).padStart(2, '0')}</b>
                                <span>{it.l}</span>
                            </div>
                        ))}
                    </div>
                )}

                <div className="cp-actions">
                    <button type="button" className="cp-btn" onClick={() => scrollToSection('rsvp')}><T k="confirmar_asistencia">Confirmar asistencia</T></button>
                    {hasMusic && (
                        <button type="button" className={`cp-music ${playing ? 'is-on' : ''}`} onClick={toggleMusic} aria-label={playing ? 'Pausar nuestra canción' : 'Escuchar nuestra canción'}>
                            <span className="cp-eq"><i /><i /><i /><i /></span>
                            {playing ? t("sonando", "Sonando") : t("nuestra_cancion", "Nuestra canción")}
                        </button>
                    )}
                </div>
            </div>

            <button type="button" className="cp-scroll" onClick={() => window.scrollTo({ top: window.innerHeight * 0.95, behavior: 'smooth' })} aria-label="Bajar"><span /></button>
        </section>
    );
}
