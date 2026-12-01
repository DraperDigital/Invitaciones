import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HelmetProvider } from 'react-helmet-async'
import * as Sentry from "@sentry/react";
import './index.css'
import App from './App.tsx'
import { setupDeferredAnalytics } from './lib/analytics'
import { registerInvittoWebMcpTools } from './lib/webmcp'

registerInvittoWebMcpTools();

Sentry.init({
  dsn: import.meta.env.VITE_SENTRY_DSN,
  integrations: [
    Sentry.browserTracingIntegration(),
    Sentry.replayIntegration(),
  ],
  tracesSampleRate: 1.0,
  replaysSessionSampleRate: 0.1,
  replaysOnErrorSampleRate: 1.0,
});

// Deferred third-party trackers (Meta Pixel, GA4, Clarity) until first user interaction
// or 4s after window `load`, keeping the initial critical rendering path clean.
setupDeferredAnalytics();

// Automatically reload on stale dynamic import after deployment
window.addEventListener('vite:preloadError', () => {
  window.location.reload();
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HelmetProvider>
      <App />
    </HelmetProvider>
  </StrictMode>,
)
