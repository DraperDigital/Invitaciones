/**
 * Deferred Sentry initialization.
 *
 * Keeps @sentry/react + rrweb session replay (~400 KB) completely out of the
 * critical entry bundle and off the main thread during initial FCP/LCP/TBT.
 *
 * - If VITE_SENTRY_DSN is not configured, this is a zero-cost no-op (the Sentry
 *   async chunk is never even downloaded).
 * - When configured, loads Sentry on first user interaction or ~3.5s after
 *   window `load` inside an idle callback.
 */

let sentryInitialized = false;

export function setupDeferredSentry() {
  if (typeof window === 'undefined' || sentryInitialized) return;

  const dsn = import.meta.env.VITE_SENTRY_DSN as string | undefined;
  if (!dsn) return;

  const startSentry = () => {
    if (sentryInitialized) return;
    sentryInitialized = true;
    cleanupListeners();

    import('@sentry/react')
      .then((Sentry) => {
        Sentry.init({
          dsn,
          integrations: [
            Sentry.browserTracingIntegration(),
            Sentry.replayIntegration(),
          ],
          tracesSampleRate: 0.2,
          replaysSessionSampleRate: 0.05,
          replaysOnErrorSampleRate: 1.0,
        });
      })
      .catch(() => {
        // Non-fatal: never break the app if error reporting fails to load
      });
  };

  let fallbackTimer: ReturnType<typeof setTimeout> | undefined;
  const interactionEvents: Array<keyof WindowEventMap> = [
    'pointerdown',
    'keydown',
    'scroll',
    'touchstart',
  ];

  const onInteraction = () => {
    if ('requestIdleCallback' in window) {
      (window as Window & { requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number })
        .requestIdleCallback(startSentry, { timeout: 1500 });
    } else {
      setTimeout(startSentry, 0);
    }
  };

  const cleanupListeners = () => {
    if (fallbackTimer !== undefined) {
      clearTimeout(fallbackTimer);
      fallbackTimer = undefined;
    }
    for (const evt of interactionEvents) {
      window.removeEventListener(evt, onInteraction);
    }
  };

  for (const evt of interactionEvents) {
    window.addEventListener(evt, onInteraction, { once: true, passive: true });
  }

  const scheduleFallback = () => {
    fallbackTimer = setTimeout(() => {
      if ('requestIdleCallback' in window) {
        (window as Window & { requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number })
          .requestIdleCallback(startSentry, { timeout: 2000 });
      } else {
        startSentry();
      }
    }, 3500);
  };

  if (document.readyState === 'complete') {
    scheduleFallback();
  } else {
    window.addEventListener('load', scheduleFallback, { once: true });
  }
}
