import { SITE_URL, SUPPORT_EMAIL, WHATSAPP_SUPPORT_URL } from './constants';

interface WebMcpToolDefinition {
    name: string;
    description: string;
    inputSchema: {
        type: 'object';
        properties: Record<string, Record<string, unknown>>;
        required?: string[];
    };
    execute: (input: Record<string, unknown>) => Promise<unknown> | unknown;
}

interface NavigatorModelContext {
    registerTool: (tool: WebMcpToolDefinition) => void;
}

declare global {
    interface Navigator {
        modelContext?: NavigatorModelContext;
    }
}

let webMcpRegistered = false;

const INVITTO_PLANS = [
    {
        id: 'clasico',
        name: 'Clásica',
        priceMxn: 499,
        billing: 'one-time',
        summary: 'Invitación digital con información del evento, cuenta regresiva, mapa, galería y confirmación por WhatsApp.',
        url: `${SITE_URL}/planes/clasica`,
    },
    {
        id: 'pro',
        name: 'Pro',
        priceMxn: 1699,
        billing: 'one-time',
        popular: true,
        summary: 'Incluye Planeador de Eventos, dashboard en tiempo real, pases QR, recordatorios automáticos, control de acompañantes, Excel y métricas.',
        url: `${SITE_URL}/planes/pro`,
    },
    {
        id: 'premium',
        name: 'Premium',
        priceMxn: 2499,
        billing: 'one-time',
        summary: 'Todo lo del Plan Pro más diseño desde cero por expertos, Save the Date digital incluido, check-in QR, dominio .com y soporte prioritario.',
        url: `${SITE_URL}/planes/premium`,
    },
    {
        id: 'concierge',
        name: 'Concierge',
        priceMxn: 4499,
        billing: 'one-time',
        summary: 'Gestión humana integral: carga de lista, envío individual por WhatsApp y seguimiento estratégico a invitados.',
        url: `${SITE_URL}/planes/concierge`,
    },
];

const NAVIGATION_ROUTES: Record<string, string> = {
    inicio: '/',
    planes: '/planes',
    ejemplos: '/ejemplos',
    crear: '/dashboard/new',
    planeador: '/planeador-de-bodas',
    confirma: '/confirma',
    faq: '/faq',
    nosotros: '/nosotros',
    contacto: '/contacto',
    terminos: '/terminos-y-condiciones',
    privacidad: '/aviso-de-privacidad',
};

export function registerInvittoWebMcpTools(): void {
    if (webMcpRegistered || typeof navigator === 'undefined') return;
    const modelContext = navigator.modelContext;
    if (!modelContext || typeof modelContext.registerTool !== 'function') return;

    webMcpRegistered = true;

    const tools: WebMcpToolDefinition[] = [
        {
            name: 'search_templates',
            description: 'Busca plantillas de invitaciones digitales de Invitto por categoría de evento y plan.',
            inputSchema: {
                type: 'object',
                properties: {
                    category: {
                        type: 'string',
                        description: 'Categoría del evento: boda, xv, infantil, cumpleanos, baby_shower, gender_reveal, bautizo, comunion, graduacion, navidad, fin_de_ano o todas.',
                    },
                    plan: {
                        type: 'string',
                        description: 'Filtro opcional de plan: Clásica, Pro o Premium.',
                    },
                    limit: {
                        type: 'number',
                        description: 'Número máximo de resultados (por defecto 12).',
                    },
                },
            },
            execute: async (input) => {
                const { CANONICAL_TEMPLATES, normalizeEventCategory } = await import('./themePresets');
                const rawCategory = typeof input?.category === 'string' && input.category.trim() ? input.category.trim() : 'todas';
                const cat = rawCategory.toLowerCase() === 'todas' ? 'todas' : normalizeEventCategory(rawCategory);
                const planFilter = typeof input?.plan === 'string' ? input.plan.trim().toLowerCase() : '';
                const limit = typeof input?.limit === 'number' && input.limit > 0 ? Math.min(input.limit, 50) : 12;

                const matches = CANONICAL_TEMPLATES.filter((tpl) => {
                    const catOk = cat === 'todas' || tpl.category === cat || Boolean(tpl.categories?.includes(cat));
                    const planOk = !planFilter || tpl.plan.toLowerCase().includes(planFilter);
                    return catOk && planOk;
                }).slice(0, limit);

                return {
                    total: matches.length,
                    category: cat,
                    templates: matches.map((tpl) => ({
                        id: tpl.id,
                        name: tpl.name,
                        plan: tpl.plan,
                        category: tpl.category,
                        previewUrl: `${SITE_URL}/i/${tpl.slug}?t=token-preview&category=${cat}`,
                    })),
                };
            },
        },
        {
            name: 'get_pricing_plans',
            description: 'Devuelve los 4 planes de pago único en MXN de Invitto (Clásica, Pro, Premium y Concierge) con precios y características.',
            inputSchema: {
                type: 'object',
                properties: {
                    planId: {
                        type: 'string',
                        description: 'ID opcional del plan: clasico, pro, premium o concierge.',
                    },
                },
            },
            execute: (input) => {
                const planId = typeof input?.planId === 'string' ? input.planId.trim().toLowerCase() : '';
                const plans = planId ? INVITTO_PLANS.filter((p) => p.id === planId) : INVITTO_PLANS;
                return {
                    currency: 'MXN',
                    billingModel: 'one-time payment per event',
                    refundPolicy: '7 días naturales si la invitación no ha sido publicada ni compartida',
                    plans,
                    pricingPageUrl: `${SITE_URL}/planes`,
                };
            },
        },
        {
            name: 'get_contact_info',
            description: 'Obtiene los canales oficiales de contacto, soporte y ubicación de Invitto México.',
            inputSchema: {
                type: 'object',
                properties: {},
            },
            execute: () => ({
                company: 'Invitto México',
                website: SITE_URL,
                email: SUPPORT_EMAIL,
                telephone: '+52-56-5031-4529',
                whatsappUrl: WHATSAPP_SUPPORT_URL,
                location: 'León, Guanajuato, México',
                supportHours: 'Lunes a sábado, 9:00 a 20:00 h (CST)',
                contactPageUrl: `${SITE_URL}/contacto`,
                aboutPageUrl: `${SITE_URL}/nosotros`,
            }),
        },
        {
            name: 'navigate_to_section',
            description: 'Navega a una sección principal de invitto.com.mx (planes, ejemplos, crear, planeador, confirma, faq, nosotros, contacto, terminos, privacidad).',
            inputSchema: {
                type: 'object',
                properties: {
                    section: {
                        type: 'string',
                        description: 'Sección destino: inicio, planes, ejemplos, crear, planeador, confirma, faq, nosotros, contacto, terminos o privacidad.',
                    },
                },
                required: ['section'],
            },
            execute: (input) => {
                const key = typeof input?.section === 'string' ? input.section.trim().toLowerCase() : 'inicio';
                const path = NAVIGATION_ROUTES[key];
                if (!path) {
                    return { ok: false, error: `Sección desconocida: ${key}`, availableSections: Object.keys(NAVIGATION_ROUTES) };
                }
                if (typeof window !== 'undefined') {
                    window.location.assign(path);
                }
                return { ok: true, navigatedTo: `${SITE_URL}${path}` };
            },
        },
    ];

    for (const tool of tools) {
        try {
            modelContext.registerTool(tool);
        } catch (err) {
            console.warn('[WebMCP] Failed to register tool:', tool.name, err);
        }
    }
}
