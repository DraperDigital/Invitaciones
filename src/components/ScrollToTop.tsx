import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { trackPageView } from "../lib/analytics";

export default function ScrollToTop() {
  const { pathname } = useLocation();
  const isInitialMountRef = useRef(true);

  useEffect(() => {
    // Reset inmediato
    window.scrollTo(0, 0);

    // Respaldo por si el contenido tarda en renderizar
    const timeout = setTimeout(() => {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }, 100);

    // El PageView inicial ya lo dispara el snippet del <head> (Meta Pixel) y gtag config (GA4).
    // Aquí solo disparamos en navegaciones SPA posteriores para no duplicar PageView.
    if (isInitialMountRef.current) {
      isInitialMountRef.current = false;
    } else {
      trackPageView(pathname);
    }

    return () => clearTimeout(timeout);
  }, [pathname]);

  return null;
}
