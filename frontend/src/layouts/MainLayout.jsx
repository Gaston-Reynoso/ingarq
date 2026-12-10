import { useEffect, useRef, useState } from "react";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import WhatsAppButton from "../components/common/WhatsAppButton";
import { Outlet, useLocation } from "react-router-dom";
import "../styles/PageTransition.css";
import "../styles/Motion.css";
import useReveal from "../hooks/useReveal";
import usePageMeta from "../hooks/usePageMeta";

const MainLayout = () => {
  const { pathname } = useLocation();
  const mainRef = useRef(null);
  const previousPath = useRef(pathname);

  // La primera carga no se anima: el contenido debe verse de inmediato.
  const [entryPath] = useState(pathname);
  const [hasNavigated, setHasNavigated] = useState(false);
  if (!hasNavigated && pathname !== entryPath) {
    setHasNavigated(true);
  }

  useReveal(mainRef, pathname);
  usePageMeta(pathname);

  // Al cambiar de página, el foco pasa al contenido nuevo (teclado y lectores
  // de pantalla); si no, queda en un enlace que puede haberse ocultado.
  useEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;
    mainRef.current.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <div className="ingarq-root">
      <Navbar />
      <main ref={mainRef} tabIndex={-1}>
        <div key={pathname} className={hasNavigated ? "page-enter" : undefined}>
          <Outlet />
        </div>
      </main>
      <Footer />
      <WhatsAppButton />
    </div>
  );
};

export default MainLayout;
