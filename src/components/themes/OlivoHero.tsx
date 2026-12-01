import { useEffect, useRef, useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Edit2 } from 'lucide-react';
import './Olivo.css';
import { T, useT } from '../../lib/templateTexts';

/**
 * Plantilla "Olivo Editorial" (boda, Pro). Basada en fotos de la pareja:
 * portada con foto, cinta con datos, historia en marco de etiqueta, cuenta regresiva,
 * collage de fotos, frase en franja olivo y preguntas frecuentes.
 */

interface Props {
    event: any;
    cfg: any;
    countdown: any;
    heroImageUrl: string | null;
    scrollToSection: (id: string) => void;
    onEditHero?: () => void;
}

const pad = (n: number) => String(Math.max(0, n || 0)).padStart(2, '0');
const toUrl = (img: any) => (typeof img === 'string' ? img : img?.url) || '';

export default function OlivoHero({ event, cfg, countdown, heroImageUrl, scrollToSection, onEditHero }: Props) {
    const t = useT();
    const root = useRef<HTMLElement>(null);
    const [open, setOpen] = useState<number | null>(0);


    const title: string = event?.title || '';
    const amp = title.indexOf('&');
    const nameA = amp > -1 ? title.slice(0, amp).trim() : title.trim();
    const nameB = amp > -1 ? title.slice(amp + 1).trim() : '';
    const date = event?.date_time ? new Date(event.date_time) : null;
    const valid = !!date && !isNaN(date.getTime());
    const dateLong = valid ? format(date!, "d 'de' MMMM, yyyy", { locale: es }) : '';
    const dateNum = valid ? format(date!, 'dd.MM.yyyy') : '';
    const venue = event?.venue_name || '';
    const city = (event?.venue_address || '').split(',').slice(-2).join(',').trim();

    const gallery: string[] = (cfg?.gallery_images || cfg?.galleryImages || cfg?.gallery || []).map(toUrl).filter(Boolean);
    const storyImg = cfg?.couple_photo || gallery[0] || heroImageUrl || '';
    const collage = gallery.slice(gallery[0] === storyImg ? 1 : 0, 7);
    const faq: { q: string; a: string }[] = Array.isArray(cfg?.faq) ? cfg.faq.filter((f: any) => f?.q && f?.a) : [];
    const showCount = countdown && (countdown.days > 0 || countdown.hours > 0 || countdown.minutes > 0);
    useEffect(() => {
        const el = root.current; if (!el) return;
        const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && e.target.classList.add('is-in')), { threshold: 0.15 });
        el.querySelectorAll('.ol-reveal').forEach((s) => io.observe(s));
        return () => io.disconnect();
    }, [showCount, collage.length, faq.length]);
    const ticker = [`${nameA}${nameB ? ' & ' + nameB : ''}`, dateNum, venue, city].filter(Boolean).join('  ✦  ');

    return (
        <section id="hero" ref={root} className="ol">
            {onEditHero && <button type="button" onClick={onEditHero} className="ol-edit" aria-label="Editar portada"><Edit2 className="h-4 w-4" /></button>}

            {/* Portada */}
            <div className="ol-cover">
                {heroImageUrl && <img className="ol-cover-img" src={heroImageUrl} alt={title} />}
                <div className="ol-cover-shade" />
                <div className="ol-cover-txt">
                    <p className="ol-mono ol-cover-pre"><T k="nos_casamos">Nos casamos</T></p>
                    <h1 className="ol-cover-names">
                        <span className="ol-serif">{nameA}</span>
                        {nameB && <span className="ol-script ol-cover-b">&amp; {nameB}</span>}
                    </h1>
                    {dateLong && <p className="ol-mono ol-cover-date">{dateLong}</p>}
                    <button type="button" className="ol-pill" onClick={() => scrollToSection('rsvp')}><T k="confirmar_asistencia">Confirmar asistencia</T></button>
                </div>
            </div>

            {/* Cinta */}
            <div className="ol-ticker" aria-hidden="true">
                <div className="ol-ticker-in">{Array.from({ length: 4 }).map((_, i) => <span key={i}>{ticker}  ✦  </span>)}</div>
            </div>

            {/* Nuestra historia */}
            <div className="ol-sec ol-paper">
                <div className="ol-story ol-reveal">
                    {storyImg && <div className="ol-ticket ol-story-img"><img src={storyImg} alt="La pareja" /></div>}
                    <div className="ol-story-txt">
                        <h2 className="ol-h2"><span className="ol-script"><T k="nuestra">Nuestra</T></span> <span className="ol-serif"><T k="historia">historia</T></span></h2>
                        <p className="ol-mono ol-body">{cfg?.welcome_message || t("despues_de_tantos_momentos_juntos_queremos", "Después de tantos momentos juntos, queremos celebrar el más importante de todos contigo.")}</p>
                        <p className="ol-mono ol-sign">— {nameA}{nameB ? ` & ${nameB}` : ''}</p>
                    </div>
                </div>
            </div>

            {/* Cuenta regresiva sobre franja con foto */}
            {showCount && (
                <div className="ol-band" style={heroImageUrl ? { ['--ol-band-img' as any]: `url("${heroImageUrl}")` } : undefined}>
                    <div className="ol-count ol-reveal">
                        {[{ v: countdown.days, l: t("dias", "Días") }, { v: countdown.hours, l: t("horas", "Horas") }, { v: countdown.minutes, l: t("minutos", "Minutos") }].map((it) => (
                            <div key={it.l} className="ol-tag"><b className="ol-mono">{pad(it.v)}</b><span className="ol-mono">{it.l}</span></div>
                        ))}
                    </div>
                </div>
            )}

            {/* Collage */}
            {collage.length > 0 && (
                <div className="ol-sec ol-paper">
                    <h2 className="ol-h2 ol-center"><span className="ol-script"><T k="nuestros">Nuestros</T></span> <span className="ol-serif"><T k="momentos">momentos</T></span></h2>
                    <div className={`ol-collage ol-collage--${Math.min(collage.length, 6)} ol-reveal`}>
                        {collage.map((src, i) => <div key={i} className="ol-ph"><img src={src} alt="" loading="lazy" /></div>)}
                    </div>
                </div>
            )}

            {/* Frase */}
            <div className="ol-quote">
                <p className="ol-serif ol-quote-txt ol-reveal">“{cfg?.welcome_quote || t("elegirte_cada_dia_ha_sido_la_decision_mas_", "Elegirte cada día ha sido la decisión más fácil de nuestra vida.")}”</p>
                <p className="ol-script ol-quote-sign">{nameA}{nameB ? ` & ${nameB}` : ''}</p>
            </div>

            {/* Preguntas frecuentes */}
            {faq.length > 0 && (
                <div className="ol-sec ol-cream">
                    <h2 className="ol-h2 ol-center"><span className="ol-serif"><T k="preguntas">Preguntas</T></span> <span className="ol-script"><T k="frecuentes">frecuentes</T></span></h2>
                    <div className="ol-faq">
                        {faq.map((f, i) => (
                            <div key={i} className={`ol-faq-item ${open === i ? 'is-open' : ''}`}>
                                <button type="button" className="ol-faq-q ol-mono" onClick={() => setOpen(open === i ? null : i)}>
                                    <b>P</b><span>{f.q}</span><i>{open === i ? '–' : '+'}</i>
                                </button>
                                <div className="ol-faq-a ol-mono"><b>R</b><span>{f.a}</span></div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </section>
    );
}
