import dotenv from "dotenv";
import { z } from "zod";

/**
 * Configuración centralizada.
 *
 * Se lee y valida UNA sola vez al arrancar. Si falta algo obligatorio en
 * producción, el proceso termina antes de abrir el puerto, con un mensaje
 * que dice qué variable falta (nunca su valor). Así un deploy mal configurado
 * falla en Render en lugar de quedar "vivo" pero roto.
 */
dotenv.config({ quiet: true });

const isProduction = process.env.DEV_MODE === "production";

/** "a, b ,c" -> ["a", "b", "c"] */
const csvList = (fallback: string) =>
  z
    .string()
    .default(fallback)
    .transform((value) =>
      value
        .split(",")
        .map((item) => item.trim().replace(/\/+$/, ""))
        .filter(Boolean),
    );

const requiredInProduction = <T extends z.ZodType>(schema: T) =>
  isProduction ? schema : schema.optional();

const EnvSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  DEV_MODE: z.enum(["development", "production"]).default("development"),

  // Base de datos
  MONGO_URI: isProduction
    ? z.string().min(1)
    : z.string().min(1).default("mongodb://localhost:27017/IngArq"),
  MONGO_DB_NAME: z.string().min(1).default("IngArq"),

  // Email (Resend)
  RESEND_API_KEY: requiredInProduction(z.string().min(1)),
  FROM_EMAIL: isProduction
    ? z.string().min(3)
    : z.string().min(3).default("IngArq <onboarding@resend.dev>"),
  ADMIN_EMAIL: requiredInProduction(z.email()),
  REPLY_TO_EMAIL: z.email().optional(),
  ENABLE_AUTOREPLY: z
    .enum(["true", "false"])
    .default("true")
    .transform((value) => value === "true"),

  // Seguridad
  ALLOWED_ORIGINS: isProduction
    ? csvList("").pipe(z.array(z.url()).min(1))
    : csvList("http://localhost:5173,http://127.0.0.1:5173"),
});

const parsed = EnvSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("[config] Variables de entorno inválidas o faltantes:");
  for (const issue of parsed.error.issues) {
    console.error(`  - ${issue.path.join(".")}: ${issue.message}`);
  }
  process.exit(1);
}

export const env = parsed.data;
export const isProd = env.DEV_MODE === "production";
