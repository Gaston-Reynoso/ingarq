import { escapeHtml } from "../utils/escapeHtml";

/**
 * Plantillas de email. Todo dato que viene del usuario pasa por escapeHtml.
 */

const layout = (content: string) => `
<div style="font-family: Arial, sans-serif; background:#f5f5f5; padding:30px;">
  <div style="max-width:600px; margin:auto; background:#ffffff; padding:30px; border-radius:8px;">
    <p style="font-size:22px; font-weight:bold; color:#222; margin:0 0 20px;">Ing<span style="color:#b91c1c;">Arq</span></p>
    ${content}
  </div>
</div>`;

/**
 * El nombre solo se usa en el saludo si parece un nombre (letras, espacios,
 * apóstrofes, puntos, guiones). Así el email que enviamos a una dirección
 * escrita por un tercero no puede llevar links ni texto arbitrario.
 */
const NAME_PATTERN = /^[\p{L}\p{M}' .-]{2,60}$/u;

export const clientConfirmationEmail = (name: string, contactEmail?: string) => {
  const greeting = NAME_PATTERN.test(name) ? `Hola ${escapeHtml(name)},` : "Hola,";
  const contactLine = contactEmail ? `✉️ ${escapeHtml(contactEmail)}<br/>` : "";

  return layout(`
    <h2 style="color:#222;">${greeting}</h2>
    <p>Gracias por contactarte con <strong>IngArq</strong>.</p>
    <p>Ya recibimos tu mensaje y en breve un profesional de nuestro equipo se pondrá en contacto con vos.</p>
    <hr style="margin:30px 0;" />
    <p style="font-size:14px; color:#777;">
      📍 Córdoba, Argentina<br/>
      ${contactLine}
      🌐 <a href="https://ingarq.com.ar" style="color:#777;">ingarq.com.ar</a>
    </p>
    <p style="font-size:12px; color:#999;">Recibiste este correo porque alguien usó esta dirección en el formulario de contacto de ingarq.com.ar. Si no fuiste vos, podés ignorarlo.</p>`);
};

export const adminNotificationEmail = (data: { name: string; email: string; message: string }) => {
  const date = new Date().toLocaleString("es-AR", { timeZone: "America/Argentina/Cordoba" });
  const message = escapeHtml(data.message).replace(/\r?\n/g, "<br/>");

  return layout(`
    <h2 style="color:#b91c1c;">📬 Nueva consulta desde la web</h2>
    <p><strong>Nombre:</strong> ${escapeHtml(data.name)}</p>
    <p><strong>Email:</strong> ${escapeHtml(data.email)}</p>
    <p><strong>Mensaje:</strong></p>
    <blockquote style="background:#f9f9f9; padding:15px; border-left:4px solid #b91c1c; margin:0;">${message}</blockquote>
    <hr />
    <p style="font-size:13px; color:#777;">Fecha: ${date} · Podés responder este email directamente al visitante.</p>`);
};
