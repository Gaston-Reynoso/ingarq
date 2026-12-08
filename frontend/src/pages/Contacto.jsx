import { useEffect, useRef, useState } from "react";
import "./Contacto.css";

// Deben coincidir con backend/src/validators/contact.schema.ts
const MIN_LENGTH = 10;
const MAX_LENGTH = 1000;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const REQUEST_TIMEOUT_MS = 90_000; // el backend (Render Free) puede tardar ~1 min en despertar
const SLOW_NOTICE_MS = 5_000;

// En producción la URL sale de VITE_BACKEND_URL (se fija al compilar).
// El valor localhost solo se usa en desarrollo.
const API_URL = (
  import.meta.env.VITE_BACKEND_URL ?? (import.meta.env.DEV ? "http://localhost:4000" : "")
).replace(/\/+$/, "");

const EMPTY_FORM = { name: "", email: "", message: "", website: "" };

const Contacto = () => {
  const [form, setForm] = useState(EMPTY_FORM);
  const [status, setStatus] = useState({ loading: false, slow: false, success: null, error: null });
  const [validationErrors, setValidationErrors] = useState({});
  const slowTimer = useRef(null);

  // Precalentamiento: despierta el backend mientras el visitante escribe.
  useEffect(() => {
    if (!API_URL) return;
    fetch(`${API_URL}/health`).catch(() => {});
    return () => clearTimeout(slowTimer.current);
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (validationErrors[name]) {
      setValidationErrors((prev) => {
        const { [name]: _omit, ...rest } = prev;
        return rest;
      });
    }
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const validateForm = () => {
    const errors = {};
    const name = form.name.trim();
    const message = form.message.trim();

    if (name.length < 2) errors.name = "Ingresá tu nombre (al menos 2 caracteres).";
    if (!EMAIL_REGEX.test(form.email.trim())) errors.email = "Ingresá un email válido.";
    if (message.length < MIN_LENGTH) {
      errors.message = `El mensaje debe tener al menos ${MIN_LENGTH} caracteres.`;
    } else if (message.length > MAX_LENGTH) {
      errors.message = `El mensaje no puede superar los ${MAX_LENGTH} caracteres.`;
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const finish = (next) => {
    clearTimeout(slowTimer.current);
    setStatus({ loading: false, slow: false, success: null, error: null, ...next });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      finish({ error: "Por favor, corregí los campos marcados." });
      return;
    }

    if (!API_URL) {
      console.error("VITE_BACKEND_URL no está configurada en este build.");
      finish({ error: "El formulario no está disponible en este momento. Escribinos por WhatsApp." });
      return;
    }

    setStatus({ loading: true, slow: false, success: null, error: null });
    slowTimer.current = setTimeout(
      () => setStatus((prev) => ({ ...prev, slow: true })),
      SLOW_NOTICE_MS,
    );

    try {
      const res = await fetch(`${API_URL}/api/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });

      // Si el servidor responde algo que no es JSON (por ejemplo, una página
      // de error del proxy), no mostramos "Unexpected token <" al visitante.
      const data = await res.json().catch(() => null);

      if (res.ok && data?.ok) {
        setForm(EMPTY_FORM);
        finish({ success: "¡Mensaje enviado! Te vamos a responder a la brevedad." });
        return;
      }

      if (data?.fields) setValidationErrors(data.fields);
      finish({ error: data?.error ?? "No pudimos enviar tu mensaje. Intentá de nuevo en unos minutos." });
    } catch (err) {
      const timedOut = err?.name === "TimeoutError";
      finish({
        error: timedOut
          ? "El servidor tardó demasiado en responder. Intentá de nuevo o escribinos por WhatsApp."
          : "No pudimos conectar con el servidor. Revisá tu conexión e intentá de nuevo.",
      });
    }
  };

  const fieldProps = (name) => ({
    id: `contact-${name}`,
    name,
    value: form[name],
    onChange: handleChange,
    "aria-invalid": validationErrors[name] ? "true" : undefined,
    "aria-describedby": validationErrors[name] ? `contact-${name}-error` : undefined,
  });

  const fieldError = (name) =>
    validationErrors[name] && (
      <p id={`contact-${name}-error`} className="error-msg validation-error">
        {validationErrors[name]}
      </p>
    );

  return (
    <section id="contacto" className="contact-section">
      <h2>Contacto</h2>
      <p className="contact-subtitle">¿Tenés un proyecto en mente? Escribinos 👇</p>

      <form className="contact-form" onSubmit={handleSubmit} noValidate>
        <label htmlFor="contact-name" className="sr-only">Nombre</label>
        <input type="text" placeholder="Tu nombre" autoComplete="name" required maxLength={100} {...fieldProps("name")} />
        {fieldError("name")}

        <label htmlFor="contact-email" className="sr-only">Email</label>
        <input type="email" placeholder="Tu email" autoComplete="email" required maxLength={254} {...fieldProps("email")} />
        {fieldError("email")}

        <label htmlFor="contact-message" className="sr-only">Mensaje</label>
        <textarea
          placeholder={`Contanos sobre tu proyecto (mín. ${MIN_LENGTH} caracteres)`}
          required
          maxLength={MAX_LENGTH}
          {...fieldProps("message")}
        />
        <p className="char-count" aria-live="polite">
          {form.message.length}/{MAX_LENGTH}
        </p>
        {fieldError("message")}

        {/* Honeypot: invisible para personas; los bots suelen completarlo. */}
        <div className="honeypot-field" aria-hidden="true">
          <label htmlFor="contact-website">No completar</label>
          <input type="text" tabIndex={-1} autoComplete="off" {...fieldProps("website")} />
        </div>

        <button type="submit" disabled={status.loading}>
          {status.loading ? "Enviando…" : "Enviar mensaje"}
        </button>

        <div aria-live="polite">
          {status.loading && status.slow && (
            <p className="info-msg">El servidor se está activando, puede demorar hasta un minuto…</p>
          )}
          {status.success && <p className="success-msg">{status.success}</p>}
          {status.error && <p className="error-msg">{status.error}</p>}
        </div>
      </form>
    </section>
  );
};

export default Contacto;
