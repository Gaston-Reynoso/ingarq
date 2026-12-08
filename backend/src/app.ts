import express from "express";
import cors from "cors";
import helmet from "helmet";
import { env } from "./config/env";
import contactRoutes from "./routes/contact.routes";
import healthRoutes from "./routes/health.routes";
import { errorHandler, notFoundHandler } from "./middlewares/errors";
import { generalLimiter } from "./middlewares/rateLimit";

export const app = express();

// Render pone un proxy delante: confiamos en un salto para leer la IP real
// del visitante (la necesita el rate limit). Si en el futuro se activa el
// proxy naranja de Cloudflare sobre api.*, esto debe revisarse.
app.set("trust proxy", 1);
app.disable("x-powered-by");

app.use(helmet());

// CORS: solo los orígenes de ALLOWED_ORIGINS pueden llamar a la API desde un
// navegador. Las peticiones sin Origin (monitores, curl) no son de navegador
// y CORS no aplica.
app.use(
  cors({
    origin: (origin, callback) => {
      callback(null, !origin || env.ALLOWED_ORIGINS.includes(origin));
    },
    methods: ["GET", "POST"],
  }),
);

app.use(express.json({ limit: "10kb" }));

app.use(healthRoutes);
app.use("/api", generalLimiter, contactRoutes);

app.use(notFoundHandler);
app.use(errorHandler);
