import { z } from "zod";

/** Debe coincidir con MESSAGE_MAX del frontend (src/pages/Contacto.jsx). */
export const MESSAGE_MIN = 10;
export const MESSAGE_MAX = 1000;

export const ContactSchema = z.object({
  name: z
    .string({ error: "Ingresá tu nombre." })
    .trim()
    .min(2, { error: "El nombre debe tener al menos 2 caracteres." })
    .max(100, { error: "El nombre no puede superar los 100 caracteres." }),
  email: z
    .string({ error: "Ingresá tu email." })
    .trim()
    .toLowerCase()
    .max(254, { error: "El email es demasiado largo." })
    .pipe(z.email({ error: "Ingresá un email válido." })),
  message: z
    .string({ error: "Escribí tu mensaje." })
    .trim()
    .min(MESSAGE_MIN, { error: `El mensaje debe tener al menos ${MESSAGE_MIN} caracteres.` })
    .max(MESSAGE_MAX, { error: `El mensaje no puede superar los ${MESSAGE_MAX} caracteres.` }),
  // Honeypot: campo invisible para personas. Si llega con contenido, es un bot.
  website: z.string().max(500).optional(),
});

export type ContactInput = z.infer<typeof ContactSchema>;

/** { name: ["msg"] } -> { name: "msg" }: un mensaje por campo para el frontend. */
export const firstErrorPerField = (error: z.ZodError): Record<string, string> => {
  const fields: Record<string, string> = {};
  for (const [field, messages] of Object.entries(z.flattenError(error).fieldErrors)) {
    const first = (messages as string[] | undefined)?.[0];
    if (first) fields[field] = first;
  }
  return fields;
};
