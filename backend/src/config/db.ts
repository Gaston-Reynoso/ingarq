import mongoose from "mongoose";
import { env } from "./env";

const MAX_RETRY_DELAY_MS = 60_000;

/**
 * Conecta a MongoDB y, si falla, reintenta con espera creciente
 * (2s, 4s, 8s... hasta 60s) en lugar de matar el proceso.
 *
 * Antes, un fallo de conexión ejecutaba process.exit(1): Render reiniciaba
 * el servicio en bucle ("Exited with status 1"). Ahora el servidor sigue
 * respondiendo y /ready informa 503 hasta que la base esté disponible.
 */
export const connectDB = async (attempt = 1): Promise<void> => {
  try {
    await mongoose.connect(env.MONGO_URI, {
      dbName: env.MONGO_DB_NAME,
      serverSelectionTimeoutMS: 10_000,
    });
    console.log(`[db] Conectado a MongoDB (base: ${env.MONGO_DB_NAME})`);
  } catch (error) {
    const delay = Math.min(1000 * 2 ** attempt, MAX_RETRY_DELAY_MS);
    const reason = error instanceof Error ? error.message : String(error);
    console.error(
      `[db] No se pudo conectar (intento ${attempt}): ${reason}. Reintento en ${delay / 1000}s`,
    );
    setTimeout(() => void connectDB(attempt + 1), delay);
  }
};

/** Ping real a la base: lo usa /ready (y mantiene activo el clúster). */
export const pingDB = async (): Promise<boolean> => {
  if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
    return false;
  }
  try {
    await mongoose.connection.db.admin().ping();
    return true;
  } catch {
    return false;
  }
};

export const disconnectDB = () => mongoose.disconnect();
