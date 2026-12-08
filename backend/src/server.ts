// env debe importarse primero: valida la configuración antes de todo lo demás.
import { env } from "./config/env";
import { app } from "./app";
import { connectDB, disconnectDB } from "./config/db";

const server = app.listen(env.PORT, () => {
  console.log(`[server] Escuchando en el puerto ${env.PORT} (${env.DEV_MODE})`);
});

void connectDB();

/**
 * Cierre ordenado: Render envía SIGTERM en cada deploy o reinicio.
 * Dejamos de aceptar conexiones, terminamos las que están en curso
 * y cerramos la conexión a la base.
 */
const shutdown = (signal: string) => {
  console.log(`[server] ${signal} recibido, cerrando…`);
  server.close(() => {
    void disconnectDB().finally(() => process.exit(0));
  });
  setTimeout(() => process.exit(1), 10_000).unref();
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
