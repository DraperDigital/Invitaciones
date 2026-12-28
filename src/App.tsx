import React, { Suspense, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ErrorBoundary from './components/ui/ErrorBoundary';
import Toaster from './components/ui/Toaster';
import { getPlatformContext } from './utils/context';
import { hayHtmlPrerenderizado } from './lib/htmlPrerenderizado';
import RetirarHtmlPrerenderizado from './components/RetirarHtmlPrerenderizado';

const DashboardLayout        = React.lazy(() => import('./components/layout/DashboardLayout'));
const CookieBanner           = React.lazy(() => import('./components/CookieBanner'));
const FloatingWhatsAppButton = React.lazy(() => import('./components/FloatingWhatsAppButton'));
const ChristmasOverlay       = React.lazy(() => import('./components/seasonal/ChristmasOverlay'));

// Auto-recover from deployment version changes (Vite dynamic import preload errors)
if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    const lastReload = sessionStorage.getItem('invitto_last_chunk_reload');
    const now = Date.now();
    if (!lastReload || now - parseInt(lastReload, 10) > 10000) {
      sessionStorage.setItem('invitto_last_chunk_reload', now.toString());
      window.location.reload();
    }
  });
}

// Lazy-loaded pages — each page gets its own chunk (split at route level)
const HomePage            = React.lazy(() => import('./pages/HomePage'));
const SaveTheDatePage     = React.lazy(() => import('./pages/SaveTheDatePage'));
const LoginPage           = React.lazy(() => import('./pages/LoginPage'));
const Dashboard           = React.lazy(() => import('./pages/Dashboard'));
const EventWizard         = React.lazy(() => import('./pages/EventWizard'));

const InvitationPage      = React.lazy(() => import('./pages/InvitationPage'));
const ExamplesPage        = React.lazy(() => import('./pages/ExamplesPage'));
const PlanesPage          = React.lazy(() => import('./pages/PlanesPage'));
const FaqPage             = React.lazy(() => import('./pages/FaqPage'));
const CheckoutPage        = React.lazy(() => import('./pages/CheckoutPage'));
const PagarUsPage         = React.lazy(() => import('./pages/PagarUsPage'));
const NotFoundPage        = React.lazy(() => import('./pages/NotFoundPage'));
const CarlosYFrida        = React.lazy(() => import('./pages/carlos-y-frida'));
const DashboardHome       = React.lazy(() => import('./pages/dashboard/DashboardHome'));
const EventRSVPs          = React.lazy(() => import('./pages/dashboard/EventRSVPs'));
const CheckIn             = React.lazy(() => import('./pages/dashboard/CheckIn'));
const Planning            = React.lazy(() => import('./pages/dashboard/Planning'));
const GiftRegistry        = React.lazy(() => import('./pages/dashboard/GiftRegistry'));
const SharedPlan          = React.lazy(() => import('./pages/SharedPlan'));
const SettingsPage        = React.lazy(() => import('./pages/dashboard/SettingsPage'));
const AvisoPrivacidadPage  = React.lazy(() => import('./pages/AvisoPrivacidadPage'));
const Terms               = React.lazy(() => import('./pages/Terms'));
const CookiesPolicyPage   = React.lazy(() => import('./pages/CookiesPolicyPage'));
const AboutPage           = React.lazy(() => import('./pages/AboutPage'));
const ContactPage         = React.lazy(() => import('./pages/ContactPage'));
const Concierge           = React.lazy(() => import('./pages/Concierge'));
const ConciergeLanding    = React.lazy(() => import('./pages/ConciergeLanding'));
const DesignEditor        = React.lazy(() => import('./pages/DesignEditor'));

// Corporate B2B Branch (Invitto One)
const OneHomePage         = React.lazy(() => import('./pages/corporate/OneHomePage'));

// Plan landing pages
const PlanClasica          = React.lazy(() => import('./pages/planes/PlanClasicaPage'));
const PlanPro              = React.lazy(() => import('./pages/planes/PlanProPage'));
const PlanPremium          = React.lazy(() => import('./pages/planes/PlanPremiumPage'));
const PlanConcierge        = React.lazy(() => import('./pages/planes/PlanConciergePage'));

// Blog pages
const BlogIndex            = React.lazy(() => import('./pages/blog/BlogIndexPage'));
const BlogPost             = React.lazy(() => import('./pages/blog/BlogPostPage'));

// SEO programmatic landing pages
const InvitacionesBoda       = React.lazy(() => import('./pages/seo/InvitacionesBodaPage'));
const GuiaInvitacionesBoda   = React.lazy(() => import('./pages/seo/GuiaInvitacionesBodaPage'));
const GuiaPlaneadorBoda      = React.lazy(() => import('./pages/seo/GuiaPlaneadorBodaPage'));
const InvitacionesXV         = React.lazy(() => import('./pages/seo/InvitacionesXVPage'));
const InvitacionesCumpleanos = React.lazy(() => import('./pages/seo/InvitacionesCumpleanosPage'));
const InvitacionesInfantiles = React.lazy(() => import('./pages/seo/InvitacionesInfantilesPage'));
const InvitacionesBautizo    = React.lazy(() => import('./pages/seo/InvitacionesBautizoPage'));
const InvitacionesComunion   = React.lazy(() => import('./pages/seo/InvitacionesPrimeraComunionPage'));
const InvitacionesBabyShower = React.lazy(() => import('./pages/seo/InvitacionesBabyShowerPage'));
const InvitacionesGraduacion = React.lazy(() => import('./pages/seo/InvitacionesGraduacionPage'));
const InvitacionesCDMX       = React.lazy(() => import('./pages/seo/InvitacionesCDMXPage'));
const InvitacionesGDL        = React.lazy(() => import('./pages/seo/InvitacionesGuadalajaraPage'));
const InvitacionesMTY        = React.lazy(() => import('./pages/seo/InvitacionesMonterreyPage'));
const InvitacionesLeon       = React.lazy(() => import('./pages/seo/InvitacionesLeonPage'));
const InvitacionesVsPapel    = React.lazy(() => import('./pages/seo/InvitacionesVsPapelPage'));
const InvitacionesRevelacion = React.lazy(() => import('./pages/seo/InvitacionesRevelacionPage'));
const InvittoVsPaperless     = React.lazy(() => import('./pages/seo/InvittoVsPaperlessPage'));
const InvittoVsGreenvelope   = React.lazy(() => import('./pages/seo/InvittoVsGreenvelopePage'));
const InvittoVsOtras         = React.lazy(() => import('./pages/seo/InvittoVsOtrasPage'));
const ComparativasHub        = React.lazy(() => import('./pages/seo/ComparativasHub'));

// Seasonal campaign landing pages (shared parameterized template)
const SeasonalCampaignLanding = React.lazy(() => import('./pages/seasonal/SeasonalCampaignLanding'));

// Minimal inline fallback with Invitto brand logo
const PageFallback = () => hayHtmlPrerenderizado() ? null : (
  <div className="min-h-screen flex items-center justify-center bg-[#FDFBF7]">
    <div className="flex flex-col items-center justify-center space-y-3">
      <img src="/logo.png?v=3" alt="Invitto" className="h-9 sm:h-10 w-auto animate-pulse object-contain drop-shadow-sm" />
    </div>
  </div>
);

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { session, loading } = useAuth();
  const location = useLocation();
  if (loading) return <PageFallback />;

  // Rutas públicas dentro de /dashboard (el creador de borradores y el demo del planeador son accesibles sin login)
  const isPublicDashboardRoute =
    location.pathname === '/dashboard/new' ||
    location.pathname === '/dashboard/planeacion' ||
    location.pathname.startsWith('/dashboard/planeacion/') ||
    location.pathname === '/dashboard/planeador' ||
    location.pathname.startsWith('/dashboard/planeador/');

  if (!session && !isPublicDashboardRoute) {
    const redirect = location.pathname + location.search;
    return <Navigate to={`/login?redirect=${encodeURIComponent(redirect)}`} replace />;
  }
  return <>{children}</>;
};

const RootIndexRoute = () => {
  const { isCorporate } = getPlatformContext();
  return isCorporate ? <OneHomePage /> : <HomePage />;
};

function EventRedirect() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  return <Navigate to={`/dashboard/events/${id}${location.search}`} replace />;
}

function DemoAccountEntry() {
  const { enterDemoMode } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    enterDemoMode();
    navigate('/dashboard', { replace: true });
  }, [enterDemoMode, navigate]);

  return <PageFallback />;
}

function AppRoutes() {
  return (
    <Suspense fallback={<PageFallback />}>
      <Routes>
        {/* Public Routes */}
        <Route path="/"              element={<RootIndexRoute />} />
        <Route path="/ejemplos"      element={<ExamplesPage />} />
        <Route path="/planes"        element={<PlanesPage />} />
        <Route path="/faq"           element={<FaqPage />} />
        <Route path="/checkout"      element={<CheckoutPage />} />
        {/* Pago en dólares en Vendora para quien viene de /us (México no pasa por aquí) */}
        <Route path="/pagar-us"      element={<PagarUsPage />} />
        <Route path="/login"         element={<LoginPage />} />
        <Route path="/demo"          element={<DemoAccountEntry />} />
        <Route path="/dashboard/demo" element={<DemoAccountEntry />} />
        <Route path="/i/:slug"          element={<InvitationPage />} />
        <Route path="/std/:slug"        element={<SaveTheDatePage />} />
        <Route path="/std"              element={<Navigate to="/std/demo-editorial" replace />} />
        <Route path="/save-the-date"    element={<Navigate to="/std/demo-editorial" replace />} />
        <Route path="/save-the-dates"   element={<Navigate to="/std/demo-editorial" replace />} />
        <Route path="/preview/:slug"    element={<InvitationPage />} />
        <Route path="/invitacion/:slug" element={<InvitationPage />} />
        <Route path="/i/cecilia-70"     element={<Navigate to="/i/cumplea%C3%B1os-cecilia-h2657" replace />} />
        <Route path="/cecilia-70"       element={<Navigate to="/i/cumplea%C3%B1os-cecilia-h2657" replace />} />
        <Route path="/boda-cinematica-motion-premium" element={<Navigate to="/i/boda-cinematica-motion-premium" replace />} />
        <Route path="/baby-posada" element={<Navigate to="/i/boda-cinematica-motion-premium" replace />} />
        <Route path="/baby-posada-revelacion" element={<Navigate to="/i/boda-cinematica-motion-premium" replace />} />
        <Route path="/aviso-de-privacidad" element={<AvisoPrivacidadPage />} />
        <Route path="/privacy-policy"      element={<AvisoPrivacidadPage />} />
        <Route path="/privacy"             element={<AvisoPrivacidadPage />} />
        <Route path="/terminos-y-condiciones" element={<Terms />} />
        <Route path="/terminos"      element={<Terms />} />
        <Route path="/terms"         element={<Terms />} />
        <Route path="/cookies"       element={<CookiesPolicyPage />} />
        <Route path="/politica-de-cookies" element={<Navigate to="/cookies" replace />} />
        <Route path="/nosotros"      element={<AboutPage />} />
        <Route path="/about"         element={<AboutPage />} />
        <Route path="/contacto"      element={<ContactPage />} />
        <Route path="/contact"       element={<ContactPage />} />
        <Route path="/concierge"     element={<Concierge />} />
        <Route path="/concierge-service" element={<ConciergeLanding />} />
        <Route path="/confirma"      element={<ConciergeLanding />} />
        <Route path="/invitto-confirma" element={<Navigate to="/confirma" replace />} />
        <Route path="/one"           element={<OneHomePage />} />
        <Route path="/corporativo"   element={<OneHomePage />} />

        {/* Seasonal Campaign Landing Pages (shared template) */}
        <Route path="/posadas"       element={<SeasonalCampaignLanding campaignKey="posadas" />} />
        <Route path="/cena-navidad"  element={<SeasonalCampaignLanding campaignKey="cena-navidad" />} />
        <Route path="/fin-de-ano"    element={<SeasonalCampaignLanding campaignKey="fin-de-ano" />} />

        {/* SEO Programmatic Landing Pages */}
        <Route path="/invitaciones-digitales-boda"                 element={<InvitacionesBoda />} />
        <Route path="/invitaciones-digitales-de-boda"              element={<GuiaInvitacionesBoda />} />
        <Route path="/guia-invitaciones-digitales-boda"            element={<GuiaInvitacionesBoda />} />
        <Route path="/planeador-de-bodas"                          element={<GuiaPlaneadorBoda />} />
        <Route path="/planeador-de-eventos"                        element={<GuiaPlaneadorBoda />} />
        <Route path="/guia-planeador-de-bodas"                     element={<GuiaPlaneadorBoda />} />
        <Route path="/invitaciones-digitales-xv-anos"              element={<InvitacionesXV />} />
        <Route path="/invitaciones-digitales-cumpleanos"           element={<InvitacionesCumpleanos />} />
        <Route path="/invitaciones-digitales-infantiles"           element={<InvitacionesInfantiles />} />
        <Route path="/invitaciones-digitales-bautizo"              element={<InvitacionesBautizo />} />
        <Route path="/invitaciones-digitales-primera-comunion"      element={<InvitacionesComunion />} />
        <Route path="/invitaciones-digitales-baby-shower"          element={<InvitacionesBabyShower />} />
        <Route path="/invitaciones-digitales-revelacion-de-genero" element={<InvitacionesRevelacion />} />
        <Route path="/invitaciones-digitales-graduacion"           element={<InvitacionesGraduacion />} />
        <Route path="/invitaciones-digitales-cdmx"                 element={<InvitacionesCDMX />} />
        <Route path="/invitaciones-digitales-guadalajara"          element={<InvitacionesGDL />} />
        <Route path="/invitaciones-digitales-monterrey"            element={<InvitacionesMTY />} />
        <Route path="/invitaciones-digitales-leon"                 element={<InvitacionesLeon />} />
        <Route path="/invitaciones-digitales-vs-papel"             element={<InvitacionesVsPapel />} />
        <Route path="/invitto-vs-paperless-post"           element={<InvittoVsPaperless />} />
        <Route path="/invitto-vs-greenvelope"              element={<InvittoVsGreenvelope />} />
        <Route path="/invitto-vs-otras-plataformas"        element={<InvittoVsOtras />} />
        <Route path="/ejemplos"                            element={<ExamplesPage />} />
        <Route path="/carlos-y-frida"                      element={<CarlosYFrida />} />
        <Route path="/carlosyfrida"                        element={<CarlosYFrida />} />
        <Route path="/i/carlos-y-frida"                    element={<CarlosYFrida />} />
        <Route path="/i/carlosyfrida"                      element={<CarlosYFrida />} />

        {/* SEO programmatic landing pages */}
        <Route path="/planes/clasica"                      element={<PlanClasica />} />
        <Route path="/planes/pro"                          element={<PlanPro />} />
        <Route path="/planes/premium"                      element={<PlanPremium />} />
        <Route path="/planes/concierge"                    element={<PlanConcierge />} />
        <Route path="/comparativas"                        element={<ComparativasHub />} />

        {/* Blog Routes */}
        <Route path="/blog"                                element={<BlogIndex />} />
        <Route path="/blog/:slug"                          element={<BlogPost />} />

        {/* Plan compartido (solo lectura, público por token) */}
        <Route path="/plan/:token"                         element={<SharedPlan />} />

        {/* Public Planner Routes (direct access) */}
        <Route path="/planeador"                           element={<Navigate to="/dashboard/planeacion/demo" replace />} />
        <Route path="/planeacion"                          element={<Navigate to="/dashboard/planeacion/demo" replace />} />
        <Route path="/planeador/:id"                       element={<Navigate to="/dashboard/planeacion/demo" replace />} />

        {/* Protected Dashboard Routes (planeacion/demo is publicly allowed via ProtectedRoute) */}
        <Route path="/dashboard" element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }>
          <Route index                        element={<DashboardHome />} />
          <Route path="invitations"           element={<Navigate to="/dashboard/events" replace />} />
          <Route path="events"                element={<Dashboard />} />
          <Route path="events/:id"            element={<EventRSVPs />} />
          <Route path="event/:id"             element={<EventRedirect />} />
          <Route path="rsvps"                 element={<EventRSVPs />} />
          <Route path="checkin"               element={<CheckIn />} />
          <Route path="checkin/:eventId"      element={<CheckIn />} />
          <Route path="planeacion"            element={<Planning />} />
          <Route path="planeacion/:id"        element={<Planning />} />
          <Route path="mesa-de-regalos"       element={<GiftRegistry />} />
          <Route path="mesa-de-regalos/:id"   element={<GiftRegistry />} />
          <Route path="planeador"             element={<Navigate to="/dashboard/planeacion/demo" replace />} />
          <Route path="planeador/:id"         element={<Navigate to="/dashboard/planeacion/demo" replace />} />
          <Route path="new"                   element={<EventWizard />} />
          <Route path="edit/:id"              element={<EventWizard />} />
          <Route path="design/:id"            element={<DesignEditor />} />
          <Route path="settings"              element={<SettingsPage />} />
        </Route>

        {/* Catch-all 404 Route */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <RetirarHtmlPrerenderizado />
    </Suspense>
  );
}

import ScrollToTop from './components/ScrollToTop';

function RoutedApp() {
  const location = useLocation();
  return (
    <>
      {/* Reset scroll on navigation */}
      <ScrollToTop />
      {/* Boundary interno: captura errores de render en cualquier ruta y reinicia su estado al cambiar de ruta */}
      <ErrorBoundary key={location.pathname} resetKey={location.pathname}>
        <AppRoutes />
      </ErrorBoundary>
      {/* Widgets flotantes no críticos: cargados de forma diferida para mantener el bundle inicial liviano */}
      {typeof window !== 'undefined' && (
        <Suspense fallback={null}>
          <FloatingWhatsAppButton />
          <CookieBanner />
          <ChristmasOverlay />
        </Suspense>
      )}
    </>
  );
}

const enNavegador = (children: React.ReactNode) => <BrowserRouter>{children}</BrowserRouter>;

/** `router` solo cambia al generar el HTML en la compilación (src/entry-server.tsx). */
function App({ router = enNavegador }: { router?: (children: React.ReactNode) => React.ReactNode }) {
  return (
    // Boundary externo: captura errores en AuthProvider o BrowserRouter
    <ErrorBoundary>
      <ToastProvider>
        <AuthProvider>
          {router(<RoutedApp />)}
        </AuthProvider>
        {/* Toaster fuera del router para que sobreviva navegaciones */}
        <Toaster />
      </ToastProvider>
    </ErrorBoundary>
  );
}

export default App;
