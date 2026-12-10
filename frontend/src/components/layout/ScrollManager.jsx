import { useEffect, useLayoutEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

// Posición de scroll de cada entrada del historial.
const positions = new Map();

// Al navegar a una página nueva se empieza arriba; con Atrás y Adelante se
// vuelve a donde se estaba. Debe montarse antes que las rutas, para mover el
// scroll antes de que el header lea la posición.
const ScrollManager = () => {
  const { key } = useLocation();
  const navigationType = useNavigationType();
  const previousKey = useRef(key);

  useEffect(() => {
    // Mientras la app está abierta, la restauración la hace este componente.
    // Al salir o recargar se devuelve al navegador.
    const manual = () => {
      window.history.scrollRestoration = "manual";
    };
    const auto = () => {
      window.history.scrollRestoration = "auto";
    };

    manual();
    window.addEventListener("pagehide", auto);
    window.addEventListener("pageshow", manual);
    return () => {
      window.removeEventListener("pagehide", auto);
      window.removeEventListener("pageshow", manual);
      auto();
    };
  }, []);

  useLayoutEffect(() => {
    if (previousKey.current !== key) {
      previousKey.current = key;
      const top = navigationType === "POP" ? (positions.get(key) ?? 0) : 0;
      // "instant" evita el desplazamiento suave definido en html.
      window.scrollTo({ top, left: 0, behavior: "instant" });
    }

    const save = () => positions.set(key, window.scrollY);
    window.addEventListener("scroll", save, { passive: true });
    return () => window.removeEventListener("scroll", save);
  }, [key, navigationType]);

  return null;
};

export default ScrollManager;
