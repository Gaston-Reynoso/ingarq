import { useState, useEffect, useLayoutEffect, useRef } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import "../../styles/Navbar.css";
import ModeToggle from "./ModeToggle";
// Copia reducida de icon.png (el original se conserva en assets).
import icon from "../../assets/icon-192.png";

// Debe coincidir con el breakpoint del menú móvil en Navbar.css.
const MOBILE_QUERY = "(max-width: 900px)";

const Navbar = () => {
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [openMenu, setOpenMenu] = useState(false);
  const toggleRef = useRef(null);
  const menuRef = useRef(null);
  const lastScrollRef = useRef(0);

  // Cierra el menú ante cualquier cambio de ruta, incluidos Atrás y Adelante.
  // Se ajusta durante el render para no encadenar un efecto.
  const { key: locationKey } = useLocation();
  const [lastLocationKey, setLastLocationKey] = useState(locationKey);
  if (locationKey !== lastLocationKey) {
    setLastLocationKey(locationKey);
    setOpenMenu(false);
    setHidden(false);
  }

  const closeMenu = () => setOpenMenu(false);

  // Al cambiar de ruta, ScrollManager mueve la página: ese salto no cuenta como
  // "bajar" y no debe ocultar el header.
  useLayoutEffect(() => {
    lastScrollRef.current = window.scrollY;
  }, [locationKey]);

  useEffect(() => {
    const handleScroll = () => {
      // Safari iOS informa valores negativos durante el rebote.
      const currentScroll = Math.max(window.scrollY, 0);

      setScrolled(currentScroll > 20);
      setHidden(currentScroll > lastScrollRef.current && currentScroll > 120);
      lastScrollRef.current = currentScroll;
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Mientras el menú está abierto: bloqueo de scroll, foco, teclado y resize.
  useEffect(() => {
    if (!openMenu) return;

    const root = document.documentElement;
    const toggle = toggleRef.current;
    const links = [...menuRef.current.querySelectorAll("a")];
    const mobile = window.matchMedia(MOBILE_QUERY);

    root.classList.add("menu-open");
    links[0]?.focus({ preventScroll: true });

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpenMenu(false);
        toggle.focus();
        return;
      }

      // El foco circula entre el botón y los enlaces del menú.
      if (event.key === "Tab") {
        const items = [toggle, ...links];
        const index = items.indexOf(document.activeElement);
        const step = event.shiftKey ? -1 : 1;
        const next = index === -1 ? 0 : (index + step + items.length) % items.length;
        event.preventDefault();
        items[next].focus();
      }
    };

    const handleBreakpoint = (event) => {
      if (!event.matches) setOpenMenu(false);
    };

    document.addEventListener("keydown", handleKeyDown);
    mobile.addEventListener("change", handleBreakpoint);

    return () => {
      root.classList.remove("menu-open");
      document.removeEventListener("keydown", handleKeyDown);
      mobile.removeEventListener("change", handleBreakpoint);
    };
  }, [openMenu]);

  const className = [
    "nav",
    scrolled && "nav--scrolled",
    hidden && !openMenu && "nav--hidden",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    // Si el foco entra al header (teclado), debe verse.
    <header className={className} onFocus={() => setHidden(false)}>
      {openMenu && (
        <div className="nav-backdrop" onClick={closeMenu} aria-hidden="true" />
      )}

      <div className="container nav-inner">

        {/* ===== Brand ===== */}
        <Link to="/" className="brand" onClick={closeMenu}>
          <img src={icon} alt="IngArq" className="brand-icon" />
        </Link>

        {/* ===== Mobile Toggle =====
            Va antes que los enlaces para que el orden de tabulación sea natural. */}
        <button
          ref={toggleRef}
          type="button"
          className="nav-toggle"
          onClick={() => setOpenMenu((v) => !v)}
          aria-expanded={openMenu}
          aria-controls="menu-principal"
          aria-label={openMenu ? "Cerrar menú" : "Abrir menú"}
        >
          <span />
          <span />
          <span />
        </button>

        {/* ===== Links ===== */}
        <nav
          ref={menuRef}
          id="menu-principal"
          aria-label="Principal"
          className={`nav-links ${openMenu ? "open" : ""}`}
        >
          <NavLink to="/" onClick={closeMenu}>
            Inicio
          </NavLink>

          <NavLink to="/servicios" onClick={closeMenu}>
            Servicios
          </NavLink>

          <NavLink to="/sobre" onClick={closeMenu}>
            Nosotros
          </NavLink>

          <NavLink to="/contacto" className="cta" onClick={closeMenu}>
            Contacto
          </NavLink>
        </nav>

        {/* ===== Modo claro / oscuro ===== */}
        <ModeToggle />
      </div>
    </header>
  );
};

export default Navbar;
