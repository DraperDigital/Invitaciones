import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HelmetProvider } from 'react-helmet-async'
import './index.css'
import App from './App.tsx'
import { setupDeferredAnalytics } from './lib/analytics'
import { setupDeferredSentry } from './lib/sentry'
import { registerInvittoWebMcpTools } from './lib/webmcp'
import { capturarReferido } from './lib/referido'
import { getPlatformContext } from './utils/context'
import { captureMarketFromUrl } from './lib/market'

// Link de afiliado (?ref=CODIGO): se guarda antes de cualquier redirección
capturarReferido();

// ?mercado=us (viene de invitto.com.mx/us): paga en dólares en Vendora
captureMarketFromUrl();

registerInvittoWebMcpTools();

// En el subdominio corporativo la raíz es otra página: no mostrar la portada estática.
if (getPlatformContext().isCorporate) {
  document.getElementById('prerender')?.remove();
}

// Deferred error monitoring (@sentry/react + rrweb split into async chunk,
// loaded after first interaction or idle post-load to keep TBT green).
setupDeferredSentry();

// Deferred third-party trackers (Meta Pixel, GA4, Clarity, Vendora) until first
// user interaction or 4s after window `load`, keeping the critical rendering path clean.
setupDeferredAnalytics();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HelmetProvider>
      <App />
    </HelmetProvider>
  </StrictMode>,
)
