// Mercado: 'mx' (el de siempre, cobra en pesos en el checkout de Invitto) o
// 'us' (quien llega de invitto.com.mx/us: paga en dólares en Vendora).
// Se marca con ?mercado=us en la URL y se guarda en localStorage, para que sobreviva
// al inicio de sesión con Google y a la navegación. ?mercado=mx lo regresa a pesos.

export type Market = 'mx' | 'us';

const MARKET_KEY = 'invitto_market';

// Precios en dólares de los checkouts de Vendora (solo para mostrarlos en botones).
export const USD_PRICES: Record<string, number> = {
    clasico: 29,
    pro: 79,
    premium: 139,
    concierge: 249,
};

export function captureMarketFromUrl(): void {
    if (typeof window === 'undefined') return;
    try {
        const m = new URLSearchParams(window.location.search).get('mercado')?.toLowerCase();
        if (m === 'us' || m === 'mx') localStorage.setItem(MARKET_KEY, m);
    } catch {
        // sin localStorage: se queda en pesos
    }
}

export function setMarket(m: Market): void {
    try { localStorage.setItem(MARKET_KEY, m); } catch { /* sin localStorage */ }
}

export function getMarket(): Market {
    if (typeof window === 'undefined') return 'mx';
    try {
        return localStorage.getItem(MARKET_KEY) === 'us' ? 'us' : 'mx';
    } catch {
        return 'mx';
    }
}
