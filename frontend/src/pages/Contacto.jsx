import { useEffect, useRef, useState } from "react";
import { CircleAlert, CircleCheck } from "lucide-react";
import "./Contacto.css";
import { WHATSAPP_URL } from "../config/whatsapp";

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
const IDLE = { loading: false, slow: false, success: null, error: null, help: false };
const VISIBLE_FIELDS = ["name", "email", "message"];

// Lleva el foco al primer campo con error, en el orden en que se ven.
const focusFirstInvalid = (errors) => {
  const field = VISIBLE_FIELDS.find((name) => errors[name]);
  if (field) document.getElementById(`contact-${field}`)?.focus();
};

const Contacto = () => {
  const [form, setForm] = useState(EMPTY_FORM);
  const [status, setStatus] = useState(IDLE);
  const [validationErrors, setValidationErrors] = useState({});
  const slowTimer = useRef(null);
  // Bloquea un segundo envío antes de que el botón llegue a deshabilitarse.
  const sending = useRef(false);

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
    // Al escribir de nuevo, el resultado del envío anterior deja de mostrarse.
    if (!status.loading && (status.success || status.error)) setStatus(IDLE);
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
    return errors;
  };

  const finish = (next) => {
    clearTimeout(slowTimer.current);
    sending.current = false;
    setStatus({ ...IDLE, ...next });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (sending.current) return;

    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      finish({ error: "Por favor, corregí los campos marcados." });
      focusFirstInvalid(errors);
      return;
    }

    if (!API_URL) {
      console.error("VITE_BACKEND_URL no está configurada en este build.");
      finish({ error: "El formulario no está disponible en este momento.", help: true });
      return;
    }

    sending.current = true;
    setStatus({ ...IDLE, loading: true });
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
      finish({
        error: data?.error ?? "No pudimos enviar tu mensaje. Intentá de nuevo en unos minutos.",
        help: !data?.fields,
      });
      if (data?.fields) focusFirstInvalid(data.fields);
    } catch (err) {
      // Si se agotó el tiempo, el servidor pudo haber recibido la consulta:
      // no se invita a reenviar sin más, para no duplicarla.
      const timedOut = err?.name === "TimeoutError";
      finish({
        error: timedOut
          ? "El servidor tardó demasiado y no pudimos confirmar el envío. Es posible que tu mensaje haya llegado: consultanos antes de reenviarlo."
          : "No pudimos conectar con el servidor. Revisá tu conexión e intentá de nuevo.",
        help: true,
      });
    }
  };

  const fieldProps = (name) => ({
    id: `contact-${name}`,
    name,
    value: form[name],
    onChange: handleChange,
    // Durante el envío no se edita: al terminar bien, el formulario se vacía.
    readOnly: status.loading,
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
      <h1>Contacto</h1>
      <p className="contact-subtitle">¿Tenés un proyecto en mente? Escribinos 👇</p>

      <form className="contact-form" onSubmit={handleSubmit} noValidate aria-busy={status.loading}>
        <label htmlFor="contact-name" className="field-label">Nombre</label>
        <input type="text" placeholder="Tu nombre" autoComplete="name" required maxLength={100} {...fieldProps("name")} />
        {fieldError("name")}

        <label htmlFor="contact-email" className="field-label">Email</label>
        <input type="email" placeholder="Tu email" autoComplete="email" required maxLength={254} {...fieldProps("email")} />
        {fieldError("email")}

        <label htmlFor="contact-message" className="field-label">Mensaje</label>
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
          {status.loading && <span className="spinner" aria-hidden="true" />}
          {status.loading ? "Enviando…" : "Enviar mensaje"}
        </button>

        <div aria-live="polite">
          {status.loading && status.slow && (
            <p className="info-msg">Enviando…</p>
          )}
          {status.success && (
            <p className="success-msg">
              <CircleCheck size={20} aria-hidden="true" />
              <span>{status.success}</span>
            </p>
          )}
          {status.error && (
            <p className="error-msg form-error">
              <CircleAlert size={20} aria-hidden="true" />
              <span>
                {status.error}
                {status.help && (
                  <>
                    {" "}
                    <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
                      Escribinos por WhatsApp
                    </a>
                  </>
                )}
              </span>
            </p>
          )}
        </div>
      </form>
    </section>
  );
};

export default Contacto;
