import type { ErrorRequestHandler, RequestHandler } from "express";

export const notFoundHandler: RequestHandler = (_req, res) => {
  res.status(404).json({ ok: false, error: "Recurso no encontrado" });
};

/**
 * Último eslabón: convierte cualquier error en una respuesta JSON sin
 * detalles internos. El detalle completo queda solo en los logs.
 */
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  const type = (err as { type?: string })?.type;

  if (type === "entity.parse.failed") {
    res.status(400).json({ ok: false, error: "El cuerpo de la solicitud no es JSON válido" });
    return;
  }
  if (type === "entity.too.large") {
    res.status(413).json({ ok: false, error: "La solicitud es demasiado grande" });
    return;
  }

  console.error("[error]", err);
  res.status(500).json({ ok: false, error: "Error interno. Intentá de nuevo más tarde." });
};
