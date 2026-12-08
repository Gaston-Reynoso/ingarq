import { Router } from "express";
import { pingDB } from "../config/db";

const router = Router();

/**
 * Liveness: ¿el proceso está vivo y responde?
 * Es el Health Check Path de Render. No toca la base, para que un problema de
 * Mongo no haga que Render reinicie un servidor sano.
 */
router.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

/**
 * Readiness: ¿puede atender consultas? Hace un ping real a MongoDB.
 * Lo usa el monitor externo; además mantiene activo el clúster de Atlas.
 */
router.get("/ready", async (_req, res) => {
  const database = await pingDB();
  res.status(database ? 200 : 503).json({
    status: database ? "ready" : "unavailable",
    database: database ? "up" : "down",
  });
});

export default router;
