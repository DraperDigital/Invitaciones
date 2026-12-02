// Initializes and coordinates Meta Pixel, Google Analytics 4, Microsoft Clarity, and Vendora.
//
// Meta Pixel:
// - The queueing stub + fbq('init', '2108628290018190') + initial PageView live directly in
//   index.html <head> so early route events (InitiateCheckout, Purchase) are queued from ms 0.
// - Only runs when location.hostname is invitto.com.mx or *.invitto.com.mx (never Netlify previews
//   or localhost).
// - Cookie consent uses Meta's official fbq('consent', 'revoke' | 'grant') API instead of
//   skipping the stub.

declare global {
    interface Window {
        clarity?: (...args: unknown[]) => void;
        dataLayer?: unknown[];
        gtag?: (...args: unknown[]) => void;
        fbq?: (...args: unknown[]) => void;
        _fbq?: unknown;
    }
}

const CLARITY_ID = (import.meta.env.VITE_CLARITY_ID as string | undefined) || 'zfve0nyeei';
const GA4_ID = (import.meta.env.VITE_GA4_ID as string | undefined) || 'G-Q3JRN12SSX';
const META_PIXEL_ID = (import.meta.env.VITE_META_PIXEL_ID as string | undefined) || '2108628290018190';

export function isProductionTrackingHost(): boolean {
    if (typeof window === 'undefined') return false;
    const host = (window.location.hostname || '').toLowerCase();
    return host === 'invitto.com.mx' || host.endsWith('.invitto.com.mx');
}

export function hasAnalyticsConsent(): boolean {
    try {
        const consent = localStorage.getItem('invitto_cookie_consent');
        if (consent === 'essential' || consent === 'necessary') {
            return false;
        }
        return true;
    } catch {
        return true;
    }
}

function loadClarity(id: string) {
    if (window.clarity) return;
    (function (c: any, l: Document, a: string, r: string, i: string) {
        c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
        const t = l.createElement(r) as HTMLScriptElement;
        t.async = true;
        t.src = 'https://www.clarity.ms/tag/' + i;
        const y = l.getElementsByTagName(r)[0];
        y.parentNode?.insertBefore(t, y);
    })(window, document, 'clarity', 'script', id);
}

function loadGA4(id: string) {
    if (window.gtag) return;
    const s = document.createElement('script');
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
    document.head.appendChild(s);

    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag() { window.dataLayer!.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', id);
}

/**
 * Fallback guarantee on production host: if index.html's inline stub somehow wasn't present,
 * install the standard Meta Pixel queueing stub + async fbevents.js immediately.
 */
function ensureMetaPixelStub(id: string) {
    if (!isProductionTrackingHost() || !id) return;
    if (typeof window.fbq === 'function') return;

    (function (f: any, b: Document, e: string, v: string, n?: any, t?: any, s?: any) {
        if (f.fbq) return;
        n = f.fbq = function () {
            n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
        };
        if (!f._fbq) f._fbq = n;
        n.push = n;
        n.loaded = true;
        n.version = '2.0';
        n.queue = [];
        t = b.createElement(e);
        t.async = true;
        t.src = v;
        s = b.getElementsByTagName(e)[0];
        s.parentNode?.insertBefore(t, s);
    })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');

    if (!hasAnalyticsConsent()) {
        window.fbq!('consent', 'revoke');
    }
    window.fbq!('init', id);
}

/**
 * Always queues/invokes Meta Pixel on invitto.com.mx (never silently drops events waiting for
 * fbevents.js). Strictly no-ops on Netlify previews, localhost, and other non-prod hosts.
 */
function callFbq(...args: unknown[]) {
    if (!isProductionTrackingHost() || !META_PIXEL_ID) return;
    ensureMetaPixelStub(META_PIXEL_ID);
    window.fbq!(...args);
}

function getCookieValue(name: string): string | undefined {
    if (typeof document === 'undefined') return undefined;
    const value = `; ${document.cookie}`;
    const parts = value.split(`; ${name}=`);
    if (parts.length === 2) return parts.pop()?.split(';').shift();
    return undefined;
}

/**
 * Reads Meta browser identifiers (_fbp / _fbc) for Conversions API (CAPI) matching.
 * If _fbc cookie isn't set yet, reconstructs it from ?fbclid= captured in URL/sessionStorage.
 */
export function getMetaBrowserIdentifiers(): { fbp?: string; fbc?: string } {
    if (typeof window === 'undefined') return {};
    const fbp = getCookieValue('_fbp');
    let fbc = getCookieValue('_fbc');

    if (!fbc) {
        try {
            const urlFbclid = new URLSearchParams(window.location.search).get('fbclid');
            const storedFbclid = urlFbclid || sessionStorage.getItem('invitto_fbclid');
            if (storedFbclid) {
                const ts = sessionStorage.getItem('invitto_fbclid_ts') || String(Date.now());
                fbc = `fb.1.${ts}.${storedFbclid}`;
            }
        } catch {
            // Ignore storage access errors
        }
    }

    return {
        fbp: fbp || undefined,
        fbc: fbc || undefined,
    };
}

// Vendora: registra visitas con sus UTM (para saber qué anuncio vendió) y deja window.vendora.utm() para el checkout.
const VENDORA_URL = (import.meta.env.VITE_VENDORA_URL as string | undefined) || 'https://vendora.drapersystems.online';
const VENDORA_TIENDA = (import.meta.env.VITE_VENDORA_TIENDA as string | undefined) || 'kids-lumina';

function loadVendora() {
    if (!VENDORA_URL || !VENDORA_TIENDA || document.querySelector('script[data-vendora]')) return;
    const s = document.createElement('script');
    s.async = true;
    s.src = `${VENDORA_URL.replace(/\/$/, '')}/v.js`;
    s.setAttribute('data-tienda', VENDORA_TIENDA);
    s.setAttribute('data-vendora', '1');
    document.head.appendChild(s);
}

let hasLoadedDeferredThirdParty = false;

export function initAnalytics() {
    if (typeof window === 'undefined') return;

    if (isProductionTrackingHost() && META_PIXEL_ID) {
        ensureMetaPixelStub(META_PIXEL_ID);
        callFbq('consent', hasAnalyticsConsent() ? 'grant' : 'revoke');
    }

    if (!hasAnalyticsConsent()) return;

    if (isProductionTrackingHost()) {
        loadVendora();
        if (CLARITY_ID) loadClarity(CLARITY_ID);
        if (GA4_ID) loadGA4(GA4_ID);
    }
}

/**
 * Updates Meta Pixel consent mode (grant/revoke) without removing the stub,
 * and initializes deferred analytics when consent is granted.
 */
export function updateAnalyticsConsent(choice: 'all' | 'essential') {
    if (typeof window === 'undefined') return;

    if (choice === 'essential') {
        callFbq('consent', 'revoke');
        return;
    }

    callFbq('consent', 'grant');
    initAnalytics();
}

/**
 * Defers secondary trackers (Vendora, GA4, Clarity) until first user interaction or
 * 4s after window `load`. Meta Pixel is NOT deferred here — its stub is initialized
 * synchronously in index.html <head> so early conversion events are never lost.
 */
export function setupDeferredAnalytics() {
    if (typeof window === 'undefined' || hasLoadedDeferredThirdParty) return;

    // Ensure Meta Pixel stub exists immediately on production host
    if (isProductionTrackingHost() && META_PIXEL_ID) {
        ensureMetaPixelStub(META_PIXEL_ID);
    }

    const interactionEvents: Array<keyof WindowEventMap> = [
        'pointerdown',
        'keydown',
        'scroll',
        'touchstart',
    ];
    let fallbackTimer: ReturnType<typeof setTimeout> | undefined;

    const cleanup = () => {
        if (fallbackTimer !== undefined) {
            clearTimeout(fallbackTimer);
            fallbackTimer = undefined;
        }
        for (const evt of interactionEvents) {
            window.removeEventListener(evt, triggerLoad);
        }
    };

    const triggerLoad = () => {
        if (hasLoadedDeferredThirdParty) return;
        hasLoadedDeferredThirdParty = true;
        cleanup();

        if (!hasAnalyticsConsent() || !isProductionTrackingHost()) return;

        loadVendora();

        const loadGtagAndClarity = () => {
            if (!hasAnalyticsConsent() || !isProductionTrackingHost()) return;
            if (GA4_ID) loadGA4(GA4_ID);
            if (CLARITY_ID) loadClarity(CLARITY_ID);
        };

        if ('requestIdleCallback' in window) {
            (window as any).requestIdleCallback(() => {
                loadGtagAndClarity();
            }, { timeout: 2500 });
        } else {
            setTimeout(loadGtagAndClarity, 500);
        }
    };

    for (const evt of interactionEvents) {
        window.addEventListener(evt, triggerLoad, { once: true, passive: true });
    }

    const scheduleFallback = () => {
        fallbackTimer = setTimeout(triggerLoad, 4000);
    };

    if (document.readyState === 'complete') {
        scheduleFallback();
    } else {
        window.addEventListener('load', scheduleFallback, { once: true });
    }
}

// Fire a conversion event across GA4 and Meta Pixel.
// On invitto.com.mx, Meta Pixel ALWAYS queues via the stub — never drops early events.
export function trackEvent(
    name: string,
    params: Record<string, unknown> = {},
    options?: { eventID?: string }
) {
    if (typeof window === 'undefined') return;

    // Google Analytics 4
    if (window.gtag) {
        window.gtag('event', name, params);
    }

    // Meta Pixel (Facebook / Instagram) — always call fbq via stub on invitto.com.mx
    const metaEventMap: Record<string, string> = {
        'page_view': 'PageView',
        'view_item': 'ViewContent',
        'select_item': 'AddToCart',
        'begin_checkout': 'InitiateCheckout',
        'purchase': 'Purchase',
        'generate_lead': 'Lead',
        'contact': 'Contact',
        'sign_up': 'CompleteRegistration',
    };

    const metaEvent = metaEventMap[name];
    const eventId = (options?.eventID || params.event_id || params.eventId) as string | undefined;
    const fbqOptions = eventId ? { eventID: eventId } : undefined;

    // Clean internal deduplication keys out of Meta custom_data payload
    const metaParams: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(params)) {
        if (k === 'event_id' || k === 'eventId' || v === undefined) continue;
        metaParams[k] = v;
    }

    if (metaEvent) {
        if (fbqOptions) {
            callFbq('track', metaEvent, metaParams, fbqOptions);
        } else {
            callFbq('track', metaEvent, metaParams);
        }
    } else {
        if (fbqOptions) {
            callFbq('trackCustom', name, metaParams, fbqOptions);
        } else {
            callFbq('trackCustom', name, metaParams);
        }
    }
}

// Track SPA route navigation across GA4 and Meta Pixel
export function trackPageView(path?: string) {
    if (typeof window === 'undefined') return;
    const pagePath = path || window.location.pathname;

    if (window.gtag) {
        window.gtag('event', 'page_view', { page_path: pagePath });
    }
    callFbq('track', 'PageView');
}
