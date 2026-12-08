import { Resend } from "resend";
import { env, isProd } from "../config/env";

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  replyTo?: string | undefined;
}

let client: Resend | null = null;

/**
 * Envía un email con Resend.
 *
 * - El cliente se crea recién al primer envío (antes se creaba al importar
 *   el módulo y, sin API key, tumbaba el servidor al arrancar).
 * - Resend NO lanza excepción cuando falla: devuelve { error }. Hay que
 *   revisarlo explícitamente; antes se registraba "OK" aunque fallara.
 * - En desarrollo, sin RESEND_API_KEY, el email se muestra en consola.
 */
export const sendEmail = async ({ to, subject, html, replyTo }: EmailMessage): Promise<void> => {
  if (!env.RESEND_API_KEY) {
    if (isProd) throw new Error("RESEND_API_KEY no configurada");
    console.log(`[email:dev] No se envía (sin RESEND_API_KEY). Asunto: "${subject}"`);
    return;
  }

  client ??= new Resend(env.RESEND_API_KEY);

  const { data, error } = await client.emails.send({
    from: env.FROM_EMAIL,
    to,
    subject,
    html,
    ...(replyTo ? { replyTo } : {}),
  });

  if (error) {
    throw new Error(`Resend rechazó el envío: ${error.name} - ${error.message}`);
  }

  console.log(`[email] Enviado (id ${data?.id ?? "desconocido"})`);
};
