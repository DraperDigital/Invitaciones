import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  Clock,
  ExternalLink,
  MessageCircle,
  QrCode,
  Zap,
} from 'lucide-react';
import Seo from '../../components/Seo';
import {
  THEME_PRESET_PROFILES,
  getTemplatesForCategory,
  getTemplatesForSeasonalOccasion,
  planCatalogBadge,
} from '../../lib/themePresets';
import { WHATSAPP_SUPPORT_NUMBER } from '../../lib/constants';
import {
  SEASONAL_CAMPAIGNS,
  SEASONAL_CAMPAIGN_LIST,
  type SeasonalCampaignKey,
  type SeasonalSellingPoint,
} from './seasonalCampaignData';

interface Props {
  campaignKey: SeasonalCampaignKey;
}

const SELLING_ICON_MAP: Record<SeasonalSellingPoint['icon'], typeof Clock> = {
  countdown: Clock,
  fast: Zap,
  whatsapp: MessageCircle,
  qr: QrCode,
};

function computeTimeLeft(targetIso: string) {
  const target = new Date(targetIso).getTime();
  const diff = Math.max(0, target - Date.now());
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  };
}

export default function SeasonalCampaignLanding({ campaignKey }: Props) {
  const config = SEASONAL_CAMPAIGNS[campaignKey];
  const location = useLocation();
  const heroRef = useRef<HTMLElement | null>(null);

  const [timeLeft, setTimeLeft] = useState(() => computeTimeLeft(config.countdownTargetIso));
  const [rsvpDemoConfirmed, setRsvpDemoConfirmed] = useState(false);
  const [showStickyBar, setShowStickyBar] = useState(false);

  // Reset interactive state if user navigates between seasonal landings
  useEffect(() => {
    setRsvpDemoConfirmed(false);
    setTimeLeft(computeTimeLeft(config.countdownTargetIso));
  }, [campaignKey, config.countdownTargetIso]);

  // Live seasonal countdown ticker
  useEffect(() => {
    const interval = setInterval(() => {
      setTimeLeft(computeTimeLeft(config.countdownTargetIso));
    }, 1000);
    return () => clearInterval(interval);
  }, [config.countdownTargetIso]);

  // Show mobile sticky CTA bar only after hero scrolls out of view
  useEffect(() => {
    const el = heroRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setShowStickyBar(!entry.isIntersecting),
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [campaignKey]);

  // Build /dashboard/new URL preserving utm_* / fbclid / gclid and pre-selecting seasonal context
  const buildWizardUrl = (themeId?: string, extraPlan?: string) => {
    const params = new URLSearchParams(location.search);
    params.set('tipo', config.wizardEventType);
    params.set('ocasion', config.key);
    params.set('theme', themeId || config.defaultTheme);
    if (extraPlan) {
      params.set('plan', extraPlan);
    }
    return `/dashboard/new?${params.toString()}`;
  };

  const primaryCtaUrl = buildWizardUrl();
  const waUrl = `https://wa.me/${WHATSAPP_SUPPORT_NUMBER}?text=${encodeURIComponent(config.waMessage)}`;

  const galleryTemplates = useMemo(
    () => getTemplatesForSeasonalOccasion(config.occasion, 6),
    [config.occasion]
  );

  const totalCategoryTemplates = useMemo(
    () => getTemplatesForCategory(config.catalogCategory).length,
    [config.catalogCategory]
  );

  const otherCampaigns = useMemo(
    () => SEASONAL_CAMPAIGN_LIST.filter((c) => c.key !== config.key),
    [config.key]
  );

  const jsonLd = useMemo(
    () => [
      {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: `${config.heroTitlePrefix}${config.heroTitleHighlight}${config.heroTitleSuffix} — Invitto`,
        description: config.seo.description,
        image: config.seo.ogImage,
        brand: { '@type': 'Brand', name: 'Invitto' },
        offers: {
          '@type': 'AggregateOffer',
          priceCurrency: 'MXN',
          lowPrice: '499',
          highPrice: '4499',
          offerCount: '4',
          availability: 'https://schema.org/InStock',
        },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: config.faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer,
          },
        })),
      },
    ],
    [config]
  );

  const { theme } = config;
  const heroPrimaryBtnTextColor = theme.isDarkHero ? '#121010' : '#FFFFFF';

  return (
    <div className="min-h-screen bg-white font-sans text-[#222B38] overflow-x-hidden">
      <Seo
        title={config.seo.title}
        description={config.seo.description}
        path={config.path}
        image={config.seo.ogImage}
        jsonLd={jsonLd}
      />

      {/* ─── Header compacto ──────────────────────────────────────────────── */}
      <header
        className="sticky top-0 z-40 w-full backdrop-blur-md border-b transition-colors"
        style={{
          backgroundColor: theme.isDarkHero ? 'rgba(18, 16, 16, 0.92)' : 'rgba(255, 255, 255, 0.92)',
          borderColor: theme.heroBorder,
        }}
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center hover:opacity-90 transition-opacity flex-shrink-0">
            <img
              src="/logo.png?v=3"
              alt="Invitto"
              className={`h-8 sm:h-9 w-auto object-contain ${theme.isDarkHero ? 'brightness-0 invert' : ''}`}
            />
          </Link>

          <nav className="hidden md:flex items-center gap-6">
            <a
              href="#plantillas"
              className="text-xs font-bold uppercase tracking-widest hover:opacity-80 transition-opacity"
              style={{ color: theme.heroMuted }}
            >
              Plantillas
            </a>
            <a
              href="#planes"
              className="text-xs font-bold uppercase tracking-widest hover:opacity-80 transition-opacity"
              style={{ color: theme.heroMuted }}
            >
              Planes
            </a>
            <a
              href="#faq"
              className="text-xs font-bold uppercase tracking-widest hover:opacity-80 transition-opacity"
              style={{ color: theme.heroMuted }}
            >
              Preguntas
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold hover:opacity-80 transition-opacity"
              style={{ color: theme.heroMuted }}
            >
              <MessageCircle className="h-4 w-4 text-emerald-500 flex-shrink-0" />
              <span className="hidden sm:inline">¿Dudas?</span>
              <span>WhatsApp</span>
            </a>

            <Link
              to={primaryCtaUrl}
              className="hidden sm:inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider shadow-sm transition-transform active:scale-95 no-underline"
              style={{
                backgroundColor: theme.accentBg,
                color: heroPrimaryBtnTextColor,
              }}
            >
              <span>{config.primaryCta}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>
      <main>

      {/* ─── 1. HERO DE CAMPAÑA ──────────────────────────────────────────── */}
      <section
        ref={heroRef}
        className="pt-10 pb-16 sm:pt-16 sm:pb-24 lg:py-24 px-4 sm:px-6 border-b"
        style={{
          backgroundColor: theme.heroBg,
          color: theme.heroText,
          borderColor: theme.heroBorder,
        }}
      >
        <div className="mx-auto max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
          {/* Columna izquierda: Copy + CTA sin muro */}
          <div className="lg:col-span-7 space-y-5 text-left">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-wider border"
                style={{
                  backgroundColor: theme.badgeBg,
                  color: theme.badgeText,
                  borderColor: theme.badgeBorder,
                }}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full flex-shrink-0"
                  style={{ backgroundColor: theme.accentBg }}
                />
                <span>{config.eyebrow}</span>
              </span>

              {timeLeft.days > 0 && (
                <span
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold border"
                  style={{
                    backgroundColor: theme.heroSurface,
                    color: theme.heroMuted,
                    borderColor: theme.heroBorder,
                  }}
                >
                  <Clock className="h-3.5 w-3.5" style={{ color: theme.accentText }} />
                  <span>
                    Faltan <strong style={{ color: theme.heroText }}>{timeLeft.days} días</strong> {config.countdownLabel}
                  </span>
                </span>
              )}
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-[52px] font-display font-extrabold leading-[1.08] tracking-tight">
              {config.heroTitlePrefix}
              <span style={{ color: theme.accentText }}>{config.heroTitleHighlight}</span>
              {config.heroTitleSuffix}
            </h1>

            <p className="text-base sm:text-lg leading-relaxed max-w-xl" style={{ color: theme.heroMuted }}>
              {config.heroSubtitle}
            </p>

            {/* CTA principal + microcopy de cero fricción */}
            <div className="pt-2 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <Link
                  to={primaryCtaUrl}
                  className="w-full sm:w-auto min-h-[54px] inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-2xl text-base font-bold shadow-xl transition-all hover:-translate-y-0.5 active:scale-[0.98] no-underline"
                  style={{
                    backgroundColor: theme.accentBg,
                    color: heroPrimaryBtnTextColor,
                  }}
                >
                  <span>{config.primaryCta}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>

                <a
                  href="#plantillas"
                  className="w-full sm:w-auto min-h-[54px] inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl text-sm font-bold border transition-colors no-underline"
                  style={{
                    backgroundColor: theme.heroSurface,
                    color: theme.heroText,
                    borderColor: theme.heroBorder,
                  }}
                >
                  <span>Ver diseños reales</span>
                </a>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-medium pt-1" style={{ color: theme.heroMuted }}>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                  <span>Diseña gratis sin cuenta</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                  <span>Borrador en 5 min</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                  <span>Sin tarjeta · Desde $499 MXN</span>
                </span>
              </div>
            </div>
          </div>

          {/* Columna derecha: Mockup móvil con proporción real de smartphone (9:19.5) */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center">
            <div
              className="w-[280px] sm:w-[310px] aspect-[9/19.5] rounded-[46px] p-2.5 shadow-2xl ring-1 ring-slate-800 bg-[#0D0D0D] relative select-none"
              style={{ boxShadow: '0 32px 68px -24px rgba(0, 0, 0, 0.5)' }}
            >
              {/* Dynamic Island / Speaker notch */}
              <div className="absolute top-4 left-1/2 -translate-x-1/2 w-24 h-4 bg-black rounded-full z-30 flex items-center justify-center">
                <div className="w-8 h-1 rounded-full bg-slate-800" />
              </div>

              <div className="w-full h-full rounded-[37px] overflow-hidden bg-[#FFFDF9] text-[#222B38] flex flex-col">
                {/* Portada festiva real (sin textos encimados sobre el diseño) */}
                <div className="relative flex-1 min-h-0 w-full overflow-hidden bg-slate-900">
                  <img
                    src={config.heroPreview.image}
                    alt={config.heroPreview.imageAlt}
                    className="w-full h-full object-cover object-top"
                    loading="eager"
                  />
                  <div className="absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-black/35 to-transparent pointer-events-none" />
                  <div className="absolute bottom-2.5 left-3 z-10">
                    <span className="px-2.5 py-1 rounded-full text-[9px] font-bold uppercase tracking-wider bg-black/70 text-white backdrop-blur-sm">
                      {config.heroPreview.badge}
                    </span>
                  </div>
                </div>

                {/* Bloque interactivo inferior: Datos + Cuenta regresiva + RSVP 1 clic */}
                <div className="shrink-0 px-4 pt-3.5 pb-3 space-y-2.5 bg-[#FFFDF9] border-t border-slate-100">
                  <div className="text-center">
                    <p className="text-sm font-display font-extrabold text-[#222B38] leading-tight truncate">
                      {config.heroPreview.eventTitle}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                      {config.heroPreview.dateLine}
                    </p>
                  </div>

                  <div className="grid grid-cols-4 gap-1.5 text-center">
                    {[
                      { val: timeLeft.days, lbl: 'días' },
                      { val: timeLeft.hours, lbl: 'hrs' },
                      { val: timeLeft.minutes, lbl: 'min' },
                      { val: timeLeft.seconds, lbl: 'seg' },
                    ].map((unit) => (
                      <div
                        key={unit.lbl}
                        className="rounded-xl py-1.5 px-1 bg-slate-100/90 border border-slate-200/70"
                      >
                        <span className="block text-xs font-extrabold leading-none text-[#222B38]">
                          {String(unit.val).padStart(2, '0')}
                        </span>
                        <span className="block text-[8px] uppercase tracking-wider text-slate-500 mt-0.5">
                          {unit.lbl}
                        </span>
                      </div>
                    ))}
                  </div>

                  <p className="text-[10px] text-slate-500 text-center font-medium truncate">
                    {config.heroPreview.venueLine}
                  </p>

                  <button
                    type="button"
                    onClick={() => setRsvpDemoConfirmed((prev) => !prev)}
                    className="w-full py-2.5 px-3 rounded-xl text-xs font-bold transition-all active:scale-95 shadow-sm cursor-pointer"
                    style={{
                      backgroundColor: rsvpDemoConfirmed ? '#15803D' : '#DF3B94',
                      color: '#FFFFFF',
                    }}
                  >
                    {rsvpDemoConfirmed ? config.heroPreview.rsvpDoneText : config.heroPreview.rsvpPrompt}
                  </button>

                  {/* Home indicator */}
                  <div className="w-24 h-1 rounded-full bg-slate-300/80 mx-auto pt-0.5" />
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-3 text-xs" style={{ color: theme.heroMuted }}>
              <span>↑ Pruébala: así confirman tus invitados</span>
              <span>·</span>
              <Link
                to={`/i/${config.heroPreview.templateSlug}?t=token-preview&category=${config.catalogCategory}`}
                className="font-bold underline underline-offset-4 hover:opacity-80"
                style={{ color: theme.accentText }}
              >
                Abrir demo
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ─── 2. GALERÍA DE PLANTILLAS REALES DE LA CATEGORÍA ─────────────── */}
      <section id="plantillas" className="py-14 sm:py-20 px-4 sm:px-6 bg-white scroll-mt-16">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div className="space-y-2 max-w-2xl">
              <span className="text-xs font-bold uppercase tracking-widest text-[#DF3B94]">
                Catálogo de temporada · {galleryTemplates.length} diseños seleccionados
              </span>
              <h2 className="text-2xl sm:text-4xl font-display font-extrabold text-[#222B38] tracking-tight">
                {config.galleryTitle}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                {config.gallerySubtitle}
              </p>
            </div>

            <Link
              to={`/ejemplos?category=${config.catalogCategory}`}
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#DF3B94] hover:underline whitespace-nowrap"
            >
              <span>Ver los {totalCategoryTemplates} diseños</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
            {galleryTemplates.map((tpl) => {
              const badge = planCatalogBadge(tpl.plan);
              const presetDesc = THEME_PRESET_PROFILES[tpl.id]?.desc;
              const previewHref = `/i/${tpl.slug}?t=token-preview&category=${config.catalogCategory}`;
              const useHref = buildWizardUrl(tpl.id);

              return (
                <article
                  key={tpl.id}
                  className="bg-white border border-slate-200/80 rounded-3xl overflow-hidden shadow-sm hover:shadow-xl hover:shadow-slate-900/5 transition-all duration-300 flex flex-col group"
                >
                  <Link
                    to={previewHref}
                    className="relative aspect-[3/4] w-full overflow-hidden bg-slate-100 block"
                  >
                    <img
                      src={tpl.thumbnail}
                      alt={`Plantilla ${tpl.name} para ${config.shortLabel}`}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent opacity-60 group-hover:opacity-75 transition-opacity" />

                    <div className="absolute top-3.5 right-3.5 z-10">
                      <span
                        className={`px-3 py-1 rounded-full text-[10px] uppercase tracking-widest font-bold backdrop-blur-md border ${badge.classes}`}
                      >
                        {badge.label}
                      </span>
                    </div>

                    <div className="absolute bottom-3.5 left-3.5 right-3.5 flex items-center justify-between text-white">
                      <span className="text-xs font-bold uppercase tracking-wider bg-black/55 backdrop-blur-sm px-3 py-1.5 rounded-full inline-flex items-center gap-1.5">
                        <span>Ver previa en vivo</span>
                        <ExternalLink className="h-3 w-3" />
                      </span>
                    </div>
                  </Link>

                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-1.5">
                      <h3 className="text-lg font-display font-extrabold text-[#222B38]">
                        {tpl.name}
                      </h3>
                      {presetDesc && (
                        <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                          {presetDesc}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
                      <Link
                        to={previewHref}
                        className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[#222B38] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors no-underline"
                      >
                        <span>Ver previa</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>

                      <Link
                        to={useHref}
                        className="min-h-[42px] px-3 py-2 rounded-xl bg-[#DF3B94] hover:bg-[#C52A7C] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors shadow-sm no-underline"
                      >
                        <span>Usar diseño</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* ─── 3. ARGUMENTOS DE VENTA ──────────────────────────────────────── */}
      <section
        className="py-14 sm:py-20 px-4 sm:px-6 border-y border-slate-100"
        style={{ backgroundColor: theme.sectionAltBg }}
      >
        <div className="mx-auto max-w-6xl space-y-10">
          <div className="max-w-2xl space-y-2">
            <span className="text-xs font-bold uppercase tracking-widest text-[#DF3B94]">
              Por qué elegir Invitto
            </span>
            <h2 className="text-2xl sm:text-4xl font-display font-extrabold text-[#222B38] tracking-tight">
              {config.sellingPointsTitle}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              {config.sellingPointsSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {config.sellingPoints.map((item) => {
              const Icon = SELLING_ICON_MAP[item.icon];
              return (
                <div
                  key={item.title}
                  className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-3"
                >
                  <div className="h-11 w-11 rounded-2xl bg-[#fdf2f8] border border-[#fbcfe8] text-[#DF3B94] flex items-center justify-center">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-display font-extrabold text-[#222B38]">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Cómo funciona en 3 pasos */}
          <div className="pt-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {config.steps.map((step, idx) => (
                <div
                  key={step.title}
                  className="bg-white/90 rounded-2xl p-5 border border-slate-200/70 flex items-start gap-4"
                >
                  <span className="h-9 w-9 rounded-full bg-[#222B38] text-white font-display font-extrabold text-sm flex items-center justify-center flex-shrink-0">
                    {idx + 1}
                  </span>
                  <div className="space-y-1">
                    <h3 className="text-sm sm:text-base font-bold text-[#222B38]">{step.title}</h3>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {step.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ─── 4. PLANES Y PRECIO (REUSA BLOQUE INVITTO DESDE $499 MXN) ────── */}
      <section id="planes" className="py-14 sm:py-20 px-4 sm:px-6 bg-white scroll-mt-16">
        <div className="mx-auto max-w-5xl">
          <div className="text-center max-w-2xl mx-auto mb-10 space-y-2.5">
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#fdf2f8] border border-[#fbcfe8] rounded-full text-xs font-bold text-[#C52A7C]">
              <Check className="h-3.5 w-3.5" />
              <span>Un solo pago · Sin suscripciones · Sin tarjeta para empezar</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-display font-extrabold text-[#222B38] tracking-tight">
              Empieza gratis, publica desde $499 MXN
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Diseña tu borrador completo sin pagar ni registrarte. Elige tu plan únicamente cuando esté lista para enviar.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            {/* Plan Clásica */}
            <div className="bg-[#F8F9FA] rounded-3xl p-7 border border-slate-200/90 flex flex-col justify-between">
              <div className="space-y-5">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
                    PLAN BÁSICO
                  </span>
                  <h3 className="text-2xl font-display font-extrabold text-[#222B38] mt-1">
                    Clásica
                  </h3>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                    {config.pricingHighlight.clasicaNote}
                  </p>
                </div>

                <div className="py-3 border-y border-slate-200/70">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-4xl font-display font-extrabold text-[#222B38]">$499</span>
                    <span className="text-xs font-bold uppercase text-slate-500">MXN · pago único</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">Activa hasta 30 días después del evento</p>
                </div>

                <ul className="space-y-2.5 text-xs sm:text-sm text-slate-700">
                  {[
                    'Cuenta regresiva e información completa del evento',
                    'Ubicación interactiva con Google Maps y Waze',
                    'Confirmación simple por WhatsApp',
                    'Música de fondo, dress code y notas de intercambio',
                  ].map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5">
                      <Check className="h-4 w-4 text-emerald-600 mt-0.5 flex-shrink-0" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-6">
                <Link
                  to={buildWizardUrl(undefined, 'clasico')}
                  className="w-full min-h-[48px] px-5 py-3 rounded-2xl bg-[#222B38] hover:bg-slate-800 text-white text-xs sm:text-sm font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-all shadow-sm no-underline"
                >
                  <span>Crear borrador gratis</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            {/* Plan Pro */}
            <div className="bg-white rounded-3xl p-7 border-2 border-[#DF3B94] shadow-xl shadow-[#DF3B94]/10 flex flex-col justify-between relative">
              <div className="absolute -top-3.5 right-6 px-3 py-1 rounded-full bg-[#DF3B94] text-white text-[10px] font-bold uppercase tracking-wider shadow-sm">
                Más popular
              </div>

              <div className="space-y-5">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#DF3B94]">
                    CONTROL TOTAL + QR
                  </span>
                  <h3 className="text-2xl font-display font-extrabold text-[#222B38] mt-1">
                    Pro
                  </h3>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                    {config.pricingHighlight.proNote}
                  </p>
                </div>

                <div className="py-3 border-y border-slate-100">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-4xl font-display font-extrabold text-[#222B38]">$1,699</span>
                    <span className="text-xs font-bold uppercase text-slate-500">MXN · pago único</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">Incluye plantillas con parallax y mesa de regalos</p>
                </div>

                <ul className="space-y-2.5 text-xs sm:text-sm text-slate-700">
                  {[
                    'Todo lo del Plan Clásica + plantillas animadas con parallax',
                    'Dashboard de confirmaciones en tiempo real',
                    'Pases digitales individuales con código QR para acceso',
                    'Control de acompañantes, Excel, recordatorios y mesa de regalos',
                  ].map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5">
                      <Check className="h-4 w-4 text-[#DF3B94] mt-0.5 flex-shrink-0" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-6">
                <Link
                  to={buildWizardUrl(undefined, 'pro')}
                  className="w-full min-h-[48px] px-5 py-3 rounded-2xl bg-[#DF3B94] hover:bg-[#C52A7C] text-white text-xs sm:text-sm font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-all shadow-lg shadow-[#DF3B94]/25 no-underline"
                >
                  <span>Empezar gratis con Pro</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>

          <div className="text-center mt-6">
            <Link
              to="/planes"
              className="text-xs sm:text-sm font-bold text-slate-600 hover:text-[#DF3B94] underline underline-offset-4 transition-colors"
            >
              Ver comparativa completa (Clásica $499 · Pro $1,699 · Premium $2,499 · Concierge $4,499) →
            </Link>
          </div>
        </div>
      </section>

      {/* ─── 5. FAQ CORTA DE TEMPORADA ───────────────────────────────────── */}
      <section
        id="faq"
        className="py-14 sm:py-20 px-4 sm:px-6 border-t border-slate-100 scroll-mt-16"
        style={{ backgroundColor: theme.sectionAltBg }}
      >
        <div className="mx-auto max-w-3xl space-y-8">
          <div className="text-center space-y-2">
            <span className="text-xs font-bold uppercase tracking-widest text-[#DF3B94]">
              Preguntas frecuentes
            </span>
            <h2 className="text-2xl sm:text-3xl font-display font-extrabold text-[#222B38]">
              Dudas comunes antes de empezar
            </h2>
          </div>

          <div className="divide-y divide-slate-200 bg-white rounded-3xl border border-slate-200/80 px-6">
            {config.faqs.map((faq) => (
              <details key={faq.question} className="py-4 group">
                <summary className="font-bold text-sm sm:text-base text-[#222B38] cursor-pointer list-none flex items-center justify-between gap-4">
                  <span>{faq.question}</span>
                  <span className="text-xl font-bold text-[#DF3B94] transition-transform duration-200 group-open:rotate-45 flex-shrink-0">
                    +
                  </span>
                </summary>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed pt-3 pr-6">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ─── 6. CTA FINAL + ENLACES A LAS OTRAS CATEGORÍAS DE TEMPORADA ─── */}
      <section className="py-14 sm:py-20 px-4 sm:px-6 bg-[#222B38] text-white">
        <div className="mx-auto max-w-4xl text-center space-y-6">
          <h2 className="text-2xl sm:text-4xl font-display font-extrabold tracking-tight">
            Arma tu invitación de {config.shortLabel} en 5 minutos
          </h2>
          <p className="text-sm sm:text-base text-slate-300 max-w-xl mx-auto">
            Empieza ahora gratis, sin crear cuenta ni ingresar tarjeta. Ve cómo queda en tu celular antes de decidir.
          </p>

          <div className="pt-1 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              to={primaryCtaUrl}
              className="w-full sm:w-auto min-h-[52px] px-8 py-3.5 rounded-2xl bg-[#DF3B94] hover:bg-[#C52A7C] text-white text-sm sm:text-base font-bold inline-flex items-center justify-center gap-2 shadow-xl shadow-[#DF3B94]/25 transition-all no-underline"
            >
              <span>{config.primaryCta}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>

            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto min-h-[52px] px-6 py-3.5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors no-underline"
            >
              <MessageCircle className="h-4 w-4 text-emerald-400" />
              <span>Hablar por WhatsApp</span>
            </a>
          </div>

          {/* Cross-links a las otras 2 landings de campaña */}
          <div className="pt-8 mt-8 border-t border-white/10">
            <p className="text-xs uppercase tracking-widest text-slate-400 font-bold mb-3">
              ¿Organizas otra celebración esta temporada?
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              {otherCampaigns.map((other) => (
                <Link
                  key={other.key}
                  to={other.path}
                  className="px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-xs font-bold text-white transition-colors no-underline inline-flex items-center gap-1.5"
                >
                  <span>Invitaciones para {other.shortLabel}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              ))}
              <Link
                to="/ejemplos"
                className="px-4 py-2 rounded-full bg-white/5 hover:bg-white/15 border border-white/10 text-xs font-semibold text-slate-300 transition-colors no-underline"
              >
                Ver todo el catálogo
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Footer mínimo (con espacio inferior seguro en móvil) ────────── */}
      </main>
      <footer className="bg-[#18202B] text-slate-400 py-8 pb-28 md:pb-10 px-4 sm:px-6 text-xs">
        <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img src="/logo.png?v=3" alt="Invitto" className="h-6 w-auto brightness-0 invert opacity-80" />
            <span>© {new Date().getFullYear()} Invitto México</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link to="/planes" className="hover:text-white transition-colors">Planes</Link>
            <Link to="/ejemplos" className="hover:text-white transition-colors">Ejemplos</Link>
            <Link to="/aviso-de-privacidad" className="hover:text-white transition-colors">Privacidad</Link>
            <Link to="/terminos" className="hover:text-white transition-colors">Términos</Link>
          </div>
        </div>
      </footer>

      {/* ─── Barra fija inferior móvil (solo al pasar el hero, nunca tapa el hero CTA) ─ */}
      {showStickyBar && (
        <div
          className="md:hidden fixed inset-x-0 bottom-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 px-4 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom,0px))] shadow-[0_-8px_24px_-12px_rgba(15,23,42,0.18)]"
        >
          <div className="flex items-center gap-2.5">
            <div className="flex-1 min-w-0">
              <p className="text-xs font-extrabold text-[#222B38] truncate">{config.shortLabel}</p>
              <p className="text-[11px] text-slate-500 truncate">Borrador gratis · Sin cuenta</p>
            </div>
            <Link
              to={primaryCtaUrl}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#DF3B94] hover:bg-[#C52A7C] text-white text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 shadow-md flex-shrink-0 no-underline active:scale-95"
            >
              <span>{config.primaryCta}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
