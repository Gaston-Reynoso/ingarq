import type { Request, Response } from "express";
import Contact from "../models/Contact";
import { env } from "../config/env";
import { sendEmail } from "../utils/sendEmail";
import { adminNotificationEmail, clientConfirmationEmail } from "../emails/templates";
import { ContactSchema, firstErrorPerField } from "../validators/contact.schema";

const errorMessage = (error: unknown) => (error instanceof Error ? error.message : String(error));

/**
 * POST /api/contact
 *
 * 1. Valida (errores en español, por campo).
 * 2. Descarta en silencio los envíos de bots (honeypot).
 * 3. Guarda la consulta: es lo primero, para no perderla aunque falle el email.
 * 4. Avisa al admin (lo crítico), con Reply-To al visitante.
 * 5. Envía la confirmación al visitante (opcional: ENABLE_AUTOREPLY).
 * Un fallo de email no hace fallar la respuesta: la consulta ya está guardada
 * y el estado de cada email queda registrado en el documento.
 */
export const handleContact = async (req: Request, res: Response) => {
  const result = ContactSchema.safeParse(req.body ?? {});

  if (!result.success) {
    res.status(400).json({
      ok: false,
      error: "Revisá los datos del formulario.",
      fields: firstErrorPerField(result.error),
    });
    return;
  }

  const { website, ...data } = result.data;

  if (website) {
    console.warn("[contact] Honeypot completado: envío descartado");
    res.status(201).json({ ok: true });
    return;
  }

  const contact = await Contact.create(data);

  let adminNotified = false;
  if (env.ADMIN_EMAIL) {
    try {
      await sendEmail({
        to: env.ADMIN_EMAIL,
        subject: "Nueva consulta desde la web — IngArq",
        html: adminNotificationEmail(data),
        replyTo: data.email,
      });
      adminNotified = true;
    } catch (error) {
      console.error(`[contact] Falló el aviso al admin (consulta ${contact.id}): ${errorMessage(error)}`);
    }
  }

  let autoreplySent = false;
  if (env.ENABLE_AUTOREPLY) {
    try {
      await sendEmail({
        to: data.email,
        subject: "Recibimos tu mensaje — IngArq",
        html: clientConfirmationEmail(data.name, env.REPLY_TO_EMAIL),
        replyTo: env.REPLY_TO_EMAIL,
      });
      autoreplySent = true;
    } catch (error) {
      console.error(`[contact] Falló la confirmación (consulta ${contact.id}): ${errorMessage(error)}`);
    }
  }

  await Contact.updateOne({ _id: contact._id }, { adminNotified, autoreplySent }).catch((error) =>
    console.error(`[contact] No se pudo registrar el estado de los emails: ${errorMessage(error)}`),
  );

  res.status(201).json({ ok: true });
};
