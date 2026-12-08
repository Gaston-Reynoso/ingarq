const ENTITIES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/**
 * Convierte texto del usuario en texto seguro para insertar en HTML.
 * Sin esto, alguien podía escribir <a href="..."> o <img> en el formulario
 * y ese HTML llegaba interpretado a los emails.
 */
export const escapeHtml = (value: string): string =>
  value.replace(/[&<>"']/g, (char) => ENTITIES[char] ?? char);
