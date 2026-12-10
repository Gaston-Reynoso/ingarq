import { useLayoutEffect } from "react";

const STEP_MS = 70; // escalonado entre elementos que entran juntos
const MAX_STEPS = 4;

// Hace aparecer los elementos con [data-reveal] a medida que se llega a ellos.
// Solo se ocultan los que están por debajo de la pantalla al montar la página:
// lo que ya se ve (o ya se pasó) no se toca.
export default function useReveal(containerRef, pageKey) {
  useLayoutEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!("IntersectionObserver" in window)) return;

    const pending = [...containerRef.current.querySelectorAll("[data-reveal]")].filter(
      (element) => element.getBoundingClientRect().top > window.innerHeight,
    );
    if (pending.length === 0) return;

    // Al terminar se quitan las clases, para no pisar los efectos hover.
    const handleAnimationEnd = (event) => {
      if (event.animationName !== "reveal") return;
      event.target.classList.remove("reveal-in");
      event.target.style.removeProperty("--reveal-delay");
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries
          .filter((entry) => entry.isIntersecting)
          .forEach(({ target }, index) => {
            observer.unobserve(target);
            target.style.setProperty("--reveal-delay", `${Math.min(index, MAX_STEPS) * STEP_MS}ms`);
            target.classList.add("reveal-in");
            target.classList.remove("reveal-pending");
          });
      },
      { rootMargin: "0px 0px -40px 0px" },
    );

    const container = containerRef.current;
    container.addEventListener("animationend", handleAnimationEnd);
    pending.forEach((element) => {
      element.classList.add("reveal-pending");
      observer.observe(element);
    });

    return () => {
      observer.disconnect();
      container.removeEventListener("animationend", handleAnimationEnd);
      pending.forEach((element) => element.classList.remove("reveal-pending", "reveal-in"));
    };
  }, [containerRef, pageKey]);
}
