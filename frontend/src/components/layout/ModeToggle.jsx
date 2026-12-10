import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

const STORAGE_KEY = "ingarq-mode"; // la misma que lee el script de index.html

const storedMode = () => {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
};

const ModeToggle = () => {
  const [mode, setMode] = useState(() => document.documentElement.dataset.mode ?? "light");

  useEffect(() => {
    document.documentElement.dataset.mode = mode;
  }, [mode]);

  // Mientras el visitante no elija, se sigue la preferencia del dispositivo.
  useEffect(() => {
    const query = window.matchMedia("(prefers-color-scheme: dark)");
    const follow = (event) => {
      if (!storedMode()) setMode(event.matches ? "dark" : "light");
    };
    query.addEventListener("change", follow);
    return () => query.removeEventListener("change", follow);
  }, []);

  const next = mode === "dark" ? "light" : "dark";
  const label = next === "dark" ? "Cambiar a modo oscuro" : "Cambiar a modo claro";
  const Icon = next === "dark" ? Moon : Sun;

  const toggle = () => {
    setMode(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Sin almacenamiento la elección dura hasta recargar.
    }
  };

  return (
    <button type="button" className="mode-toggle" onClick={toggle} aria-label={label} title={label}>
      <Icon size={20} aria-hidden="true" />
    </button>
  );
};

export default ModeToggle;
