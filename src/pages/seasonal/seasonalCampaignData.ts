import type { SeasonalOccasion } from '../../lib/themePresets';

export type SeasonalCampaignKey = 'posadas' | 'cena-navidad' | 'fin-de-ano';

export interface SeasonalSellingPoint {
  icon: 'countdown' | 'fast' | 'whatsapp' | 'qr';
  title: string;
  description: string;
}

export interface SeasonalFaqItem {
  question: string;
  answer: string;
}

export interface SeasonalThemeTokens {
  isDarkHero: boolean;
  heroBg: string;
  heroSurface: string;
  heroBorder: string;
  heroText: string;
  heroMuted: string;
  accentBg: string;
  accentBgHover: string;
  accentText: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  sectionAltBg: string;
}

export interface SeasonalCampaignConfig {
  key: SeasonalCampaignKey;
  path: string;
  shortLabel: string;
  occasion: SeasonalOccasion;
  catalogCategory: 'navidad' | 'fin_de_ano';
  wizardEventType: 'navidad' | 'fin_de_ano';
  defaultTheme: string;
  countdownTargetIso: string;
  countdownLabel: string;
  eyebrow: string;
  heroTitlePrefix: string;
  heroTitleHighlight: string;
  heroTitleSuffix: string;
  heroSubtitle: string;
  primaryCta: string;
  heroPreview: {
    image: string;
    imageAlt: string;
    badge: string;
    eventTitle: string;
    dateLine: string;
    venueLine: string;
    rsvpPrompt: string;
    rsvpDoneText: string;
    templateSlug: string;
  };
  galleryTitle: string;
  gallerySubtitle: string;
  sellingPointsTitle: string;
  sellingPointsSubtitle: string;
  sellingPoints: SeasonalSellingPoint[];
  steps: { title: string; description: string }[];
  pricingHighlight: {
    clasicaNote: string;
    proNote: string;
  };
  faqs: SeasonalFaqItem[];
  waMessage: string;
  seo: {
    title: string;
    description: string;
    ogImage: string;
  };
  theme: SeasonalThemeTokens;
}

export const SEASONAL_CAMPAIGNS: Record<SeasonalCampaignKey, SeasonalCampaignConfig> = {
  posadas: {
    key: 'posadas',
    path: '/posadas',
    shortLabel: 'Posada Navideña',
    occasion: 'posada',
    catalogCategory: 'navidad',
    wizardEventType: 'navidad',
    defaultTheme: 'posada-mexicana',
    countdownTargetIso: '2026-12-16T20:00:00-06:00',
    countdownLabel: 'para el inicio de las Posadas',
    eyebrow: 'Temporada de Posadas 2026 · México',
    heroTitlePrefix: 'Invitaciones digitales para tu ',
    heroTitleHighlight: 'Posada Navideña',
    heroTitleSuffix: '',
    heroSubtitle:
      'Olvídate de perseguir confirmaciones en el grupo de WhatsApp. Arma tu invitación con piñata, ponche, intercambio, mapa GPS y confirmación en un clic.',
    primaryCta: 'Crear mi invitación',
    heroPreview: {
      image: '/images/templates/posada-mexicana.jpg',
      imageAlt: 'Ilustración de invitación digital Posada Mexicana de Invitto',
      badge: 'Posada Mexicana',
      eventTitle: 'Posada Familia Morales',
      dateLine: '18 de diciembre · 20:00 hrs',
      venueLine: 'Jardín Los Sabinos · Mapa incluido',
      rsvpPrompt: 'Confirmar asistencia',
      rsvpDoneText: '✓ ¡Confirmado! Nos vemos en la posada',
      templateSlug: 'navidad-posada-mexicana',
    },
    galleryTitle: 'Diseños listos para tu Posada',
    gallerySubtitle:
      'Estilos navideños mexicanos y festivos sin fotos genéricas. Abre cualquier previa interactiva o úsala directo en tu borrador.',
    sellingPointsTitle: 'Todo lo que tu posada necesita sin caos en el chat',
    sellingPointsSubtitle:
      'Ideal para posadas familiares, con amigos o de oficina: tus invitados confirman desde su celular y tú sabes exactamente cuántos van.',
    sellingPoints: [
      {
        icon: 'countdown',
        title: 'Cuenta regresiva en vivo',
        description:
          'Muestra los días y horas que faltan para la posada junto con el horario de letanía, piñata, cena e intercambio.',
      },
      {
        icon: 'fast',
        title: 'Borrador listo en 5 minutos',
        description:
          'Personaliza textos, fecha, dirección y reglas del intercambio sin crear cuenta ni ingresar tarjeta para empezar.',
      },
      {
        icon: 'whatsapp',
        title: 'Confirmaciones por WhatsApp y RSVP',
        description:
          'Cada invitado confirma cuántos pases usa en un toque. Tu lista se actualiza al instante para calcular comida y aguinaldos.',
      },
      {
        icon: 'qr',
        title: 'Pases QR y mapa Waze / Maps',
        description:
          'Control de acceso con código QR para posadas de empresa o privadas, además de botón directo a Google Maps y Waze.',
      },
    ],
    steps: [
      {
        title: 'Diseña gratis sin cuenta',
        description:
          'Elige tu plantilla navideña favorita y llena los datos de tu posada en minutos con nuestro asistente.',
      },
      {
        title: 'Comparte un solo link por WhatsApp',
        description:
          'Envía tu invitación en grupos familiares, de amigos o de oficina. Se ve increíble en cualquier celular.',
      },
      {
        title: 'Cierra tu lista sin perseguir a nadie',
        description:
          'Ve quién confirmó, cuántos acompañantes lleva y genera pases QR listos para el día de la posada.',
      },
    ],
    pricingHighlight: {
      clasicaNote: 'Ideal para posadas familiares o entre amigos con ubicación, cuenta regresiva y confirmación por WhatsApp.',
      proNote: 'Perfecto para posadas de empresa o grupos grandes: dashboard en vivo, pases QR, recordatorios y control de acompañantes.',
    },
    faqs: [
      {
        question: '¿Realmente puedo armar el borrador de mi posada gratis y sin cuenta?',
        answer:
          'Sí. Tocas "Crear mi invitación", eliges diseño, agregas tus datos y ves tu invitación terminada sin registrarte ni poner tarjeta. Solo creas cuenta si decides guardarla y pagas únicamente cuando la quieras publicar.',
      },
      {
        question: '¿Puedo incluir detalles del intercambio de regalos o qué llevar?',
        answer:
          'Claro. Puedes agregar monto sugerido, dinámica del intercambio, código de vestimenta (por ejemplo suéter navideño), itinerario y hasta mesa de regalos o notas especiales.',
      },
      {
        question: '¿Sirve también para la posada de mi empresa?',
        answer:
          'Sí. Con el Plan Pro tienes pases individuales con código QR, carga masiva desde Excel y registro en tiempo real para el check-in en puerta.',
      },
      {
        question: '¿Cuánto tiempo tarda en estar lista para enviarse?',
        answer:
          'En menos de 5 minutos tienes tu borrador armado. Al publicarla obtienes tu enlace listo para compartir al instante por WhatsApp.',
      },
    ],
    waMessage: 'Hola, quiero crear una invitación digital para mi Posada Navideña con Invitto',
    seo: {
      title: 'Invitaciones Digitales para Posadas Navideñas — Crea tu borrador gratis',
      description:
        'Crea invitaciones digitales para tu Posada Navideña en 5 minutos sin cuenta ni tarjeta. Confirmación por WhatsApp, pases QR y mapa GPS desde $499 MXN.',
      ogImage: 'https://invitto.com.mx/images/templates/posada-mexicana.jpg',
    },
    theme: {
      isDarkHero: false,
      heroBg: '#FDF8F2',
      heroSurface: '#FFFFFF',
      heroBorder: '#EDE1D3',
      heroText: '#222B38',
      heroMuted: '#5C544D',
      accentBg: '#B3261E',
      accentBgHover: '#951E17',
      accentText: '#B3261E',
      badgeBg: '#FEF2F2',
      badgeText: '#B3261E',
      badgeBorder: '#FECACA',
      sectionAltBg: '#F9F4EC',
    },
  },

  'cena-navidad': {
    key: 'cena-navidad',
    path: '/cena-navidad',
    shortLabel: 'Cena de Navidad',
    occasion: 'cena_navidad',
    catalogCategory: 'navidad',
    wizardEventType: 'navidad',
    defaultTheme: 'bordado-lujo',
    countdownTargetIso: '2026-12-24T20:00:00-06:00',
    countdownLabel: 'para Nochebuena',
    eyebrow: 'Nochebuena y Navidad 2026 · México',
    heroTitlePrefix: 'Invitaciones digitales para tu ',
    heroTitleHighlight: 'Cena de Navidad',
    heroTitleSuffix: '',
    heroSubtitle:
      'Reúne a tu familia o equipo con una invitación navideña elegante, cálida y lista en minutos. Horario, menú, código de vestimenta y confirmación en un solo enlace.',
    primaryCta: 'Crear mi invitación',
    heroPreview: {
      image: '/images/templates/bordado-lujo.jpg',
      imageAlt: 'Ilustración de invitación digital Bordado de Lujo para Cena de Navidad de Invitto',
      badge: 'Bordado de Lujo',
      eventTitle: 'Cena de Navidad Familia Garza',
      dateLine: '24 de diciembre · 20:30 hrs',
      venueLine: 'Casa de los Abuelos · Ubicación GPS',
      rsvpPrompt: 'Confirmar asistencia',
      rsvpDoneText: '✓ ¡Confirmado! Feliz Navidad',
      templateSlug: 'navidad-bordado-lujo',
    },
    galleryTitle: 'Plantillas elegantes para tu Cena de Navidad',
    gallerySubtitle:
      'Ilustraciones cálidas de Nochebuena, velas y bordados festivos pensadas para cenas familiares y celebraciones especiales.',
    sellingPointsTitle: 'Organiza tu Nochebuena sin estrés y con estilo',
    sellingPointsSubtitle:
      'Que todos sepan a qué hora llegar, dónde es la cena y qué llevar — sin tener que repetir la información diez veces.',
    sellingPoints: [
      {
        icon: 'countdown',
        title: 'Cuenta regresiva navideña',
        description:
          'Despierta la emoción de Nochebuena con contador en tiempo real, itinerario de brindis, cena y apertura de regalos.',
      },
      {
        icon: 'fast',
        title: 'Lista en 5 minutos, sin registro previo',
        description:
          'Personaliza tu invitación desde el celular y mírala terminada antes de crear cuenta o elegir plan.',
      },
      {
        icon: 'whatsapp',
        title: 'Confirmación ágil por WhatsApp',
        description:
          'Sabe con certeza cuántos lugares poner en la mesa y si algún invitado tiene restricciones o platillo asignado.',
      },
      {
        icon: 'qr',
        title: 'Pases QR, mapa y mesa de regalos',
        description:
          'Comparte ubicación exacta en Waze/Google Maps, sugerencias de intercambio o mesa de regalos y pases QR si es cena en salón.',
      },
    ],
    steps: [
      {
        title: 'Elige tu estilo navideño gratis',
        description:
          'Explora diseños cálidos y elegantes, personaliza el mensaje de bienvenida y agrega horario y dirección.',
      },
      {
        title: 'Envía por WhatsApp a tu familia o invitados',
        description:
          'Un solo link elegante que abre directo en el celular sin descargar ninguna app.',
      },
      {
        title: 'Confirma lugares para tu mesa',
        description:
          'Recibe confirmaciones claras al instante y ajusta el menú o los lugares sin sorpresas de último minuto.',
      },
    ],
    pricingHighlight: {
      clasicaNote: 'Perfecto para cenas familiares de Nochebuena y Navidad con mapa, cuenta regresiva y confirmación por WhatsApp.',
      proNote: 'Ideal para cenas navideñas de empresa o salones privados: control de pases QR, recordatorios y panel en tiempo real.',
    },
    faqs: [
      {
        question: '¿Las plantillas navideñas traen foto de pareja?',
        answer:
          'No. Nuestras plantillas de Navidad y Nochebuena vienen diseñadas para eventos familiares y corporativos con ilustraciones festivas; además puedes ocultar o activar tu propia foto cuando quieras.',
      },
      {
        question: '¿Puedo empezar mi borrador sin tarjeta ni cuenta?',
        answer:
          'Sí. Diseñas tu invitación completa gratis y sin cuenta. Solo te pedimos registrarte si deseas guardar tu borrador y pagas únicamente cuando decidas publicarla.',
      },
      {
        question: '¿Se puede incluir música navideña y ubicación en mapa?',
        answer:
          'Sí. Puedes activar música de fondo, agregar mapa directo a Google Maps y Waze, código de vestimenta e indicaciones de estacionamiento.',
      },
      {
        question: '¿El pago es único o suscripción?',
        answer:
          'Es un solo pago desde $499 MXN, sin suscripciones ni cargos ocultos.',
      },
    ],
    waMessage: 'Hola, quiero crear una invitación digital para mi Cena de Navidad con Invitto',
    seo: {
      title: 'Invitaciones Digitales para Cena de Navidad — Diseña gratis en 5 min',
      description:
        'Invitaciones digitales elegantes para tu Cena de Navidad y Nochebuena. Arma tu borrador gratis sin cuenta, con mapa GPS y confirmación por WhatsApp desde $499 MXN.',
      ogImage: 'https://invitto.com.mx/images/templates/bordado-lujo.jpg',
    },
    theme: {
      isDarkHero: false,
      heroBg: '#FBF7F0',
      heroSurface: '#FFFFFF',
      heroBorder: '#E9DFCF',
      heroText: '#231F1D',
      heroMuted: '#61564E',
      accentBg: '#8E2B2B',
      accentBgHover: '#732121',
      accentText: '#8E2B2B',
      badgeBg: '#FDF2F2',
      badgeText: '#8E2B2B',
      badgeBorder: '#F5D0D0',
      sectionAltBg: '#F5EFE5',
    },
  },

  'fin-de-ano': {
    key: 'fin-de-ano',
    path: '/fin-de-ano',
    shortLabel: 'Fin de Año',
    occasion: 'fin_de_ano',
    catalogCategory: 'fin_de_ano',
    wizardEventType: 'fin_de_ano',
    defaultTheme: 'brindis-oro',
    countdownTargetIso: '2026-12-31T23:59:59-06:00',
    countdownLabel: 'para despedir el 2026',
    eyebrow: 'Año Nuevo & Nochevieja 2026 · México',
    heroTitlePrefix: 'Invitaciones digitales para tu ',
    heroTitleHighlight: 'Fin de Año',
    heroTitleSuffix: '',
    heroSubtitle:
      'Despide el año con una invitación de gala o fiesta de Nochevieja a la altura. Cuenta regresiva al brindis, dress code, pases QR y RSVP por WhatsApp en minutos.',
    primaryCta: 'Crear mi invitación',
    heroPreview: {
      image: '/images/templates/brindis-oro.jpg',
      imageAlt: 'Ilustración de invitación digital Brindis de Oro para Fin de Año de Invitto',
      badge: 'Brindis de Oro',
      eventTitle: 'Gala de Fin de Año 2026',
      dateLine: '31 de diciembre · 21:00 hrs',
      venueLine: 'Terraza Mirador · Etiqueta / Negro & Oro',
      rsvpPrompt: 'Confirmar asistencia',
      rsvpDoneText: '✓ ¡Confirmado! Nos vemos en el brindis',
      templateSlug: 'fin-brindis-oro',
    },
    galleryTitle: 'Diseños de gala y fiesta para Fin de Año',
    gallerySubtitle:
      'Desde cenas de etiqueta en negro y oro hasta fiestas disco y brindis en casa. Prueba cualquiera en vivo antes de elegir.',
    sellingPointsTitle: 'Control total para cerrar el año a lo grande',
    sellingPointsSubtitle:
      'Ya sea cena corporativa de cierre de año, fiesta privada o Nochevieja con amigos y familia, todo queda claro desde el primer clic.',
    sellingPoints: [
      {
        icon: 'countdown',
        title: 'Cuenta regresiva hacia las 12 campanadas',
        description:
          'Contador en vivo hasta el brindis de medianoche, con itinerario de recepción, cena, uvas y after party.',
      },
      {
        icon: 'fast',
        title: 'Listo en 5 minutos, sin cuenta para probar',
        description:
          'Genera tu borrador con colores, tipografía y textos festivos en minutos y revísalo en tu celular antes de registrarte.',
      },
      {
        icon: 'whatsapp',
        title: 'Confirmaciones por WhatsApp / RSVP',
        description:
          'Tus invitados confirman asistencia y acompañantes en segundos; tú ves el conteo exacto en tiempo real.',
      },
      {
        icon: 'qr',
        title: 'Pases QR para acceso ágil en puerta',
        description:
          'Evita colados en fiestas privadas o cenas de empresa con pases digitales individuales y escaneo QR desde cualquier celular.',
      },
    ],
    steps: [
      {
        title: 'Arma tu borrador gratis sin cuenta',
        description:
          'Selecciona una plantilla de Fin de Año, personaliza horario, dress code y ubicación sin ingresar tarjeta.',
      },
      {
        title: 'Comparte por WhatsApp en un clic',
        description:
          'Envía un enlace elegante con vista previa y mapa integrado de Google Maps y Waze.',
      },
      {
        title: 'Recibe confirmaciones y pases QR',
        description:
          'Controla cuántos asisten al brindis y escanea sus pases QR al llegar al salón o terraza.',
      },
    ],
    pricingHighlight: {
      clasicaNote: 'Ideal para fiestas de Nochevieja en casa o reuniones íntimas: cuenta regresiva, mapa y RSVP por WhatsApp.',
      proNote: 'El favorito para fiestas privadas y cenas corporativas de cierre de año: pases QR, check-in, Excel y recordatorios.',
    },
    faqs: [
      {
        question: '¿Funciona para cenas de cierre de año de empresas y fiestas privadas?',
        answer:
          'Sí. Contamos con diseños sobrios y de gala (como Cena de Gala, Cierre Brillante o Esmoquin), carga masiva de invitados y pases QR para controlar la entrada en el evento.',
      },
      {
        question: '¿Puedo probar y ver mi invitación antes de pagar o crear cuenta?',
        answer:
          'Totalmente. Puedes empezar tu borrador gratis sin cuenta ni tarjeta. Solo te registras al guardar y pagas un único pago cuando decidas publicarla.',
      },
      {
        question: '¿Puedo agregar código de vestimenta y ubicación en Waze/Maps?',
        answer:
          'Sí, todas las plantillas incluyen sección de código de vestimenta (formal, etiqueta, blanco y oro, etc.), cuenta regresiva y botones directos a Google Maps y Waze.',
      },
      {
        question: '¿Qué precio tienen los planes?',
        answer:
          'Empiezan desde $499 MXN en Plan Clásica y $1,699 MXN en Plan Pro (con pases QR y dashboard en vivo). Un solo pago por evento, sin mensualidades.',
      },
    ],
    waMessage: 'Hola, quiero crear una invitación digital para mi fiesta o cena de Fin de Año con Invitto',
    seo: {
      title: 'Invitaciones Digitales para Fin de Año y Año Nuevo — Crea gratis',
      description:
        'Crea invitaciones digitales de Fin de Año y Nochevieja en 5 minutos sin cuenta ni tarjeta. Cuenta regresiva, pases QR y confirmación por WhatsApp desde $499 MXN.',
      ogImage: 'https://invitto.com.mx/images/templates/brindis-oro.jpg',
    },
    theme: {
      isDarkHero: true,
      heroBg: '#121010',
      heroSurface: '#1B1816',
      heroBorder: 'rgba(217, 177, 90, 0.25)',
      heroText: '#F8F3E8',
      heroMuted: '#CFC3AB',
      accentBg: '#D9B15A',
      accentBgHover: '#C69D44',
      accentText: '#E2BE6C',
      badgeBg: 'rgba(217, 177, 90, 0.14)',
      badgeText: '#F0D38C',
      badgeBorder: 'rgba(217, 177, 90, 0.35)',
      sectionAltBg: '#F8F6F1',
    },
  },
};

export const SEASONAL_CAMPAIGN_LIST: SeasonalCampaignConfig[] = [
  SEASONAL_CAMPAIGNS.posadas,
  SEASONAL_CAMPAIGNS['cena-navidad'],
  SEASONAL_CAMPAIGNS['fin-de-ano'],
];
