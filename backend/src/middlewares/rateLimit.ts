import { rateLimit } from "express-rate-limit";

const tooMany = (message: string) => ({ ok: false, error: message });

/** Límite general para toda la API: 100 peticiones cada 15 minutos por IP. */
export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: tooMany("Demasiadas solicitudes. Probá de nuevo en unos minutos."),
});

/**
 * Formulario de contacto: 5 envíos cada 15 minutos por IP.
 * Frena el abuso del formulario para enviar correos en nombre de IngArq.
 * Solo cuentan los envíos aceptados (los que generan emails): un visitante
 * que corrige errores de validación no consume su cupo.
 */
export const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  skipFailedRequests: true,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: tooMany(
    "Recibimos varios mensajes desde tu conexión. Esperá unos minutos o escribinos por WhatsApp.",
  ),
});
