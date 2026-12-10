# Roadmap de IngArq

Actualizado: 09/12/2026.

## Reactivación

| Etapa | Estado | Responsable |
|---|---|---|
| 0. Dominio `ingarq.com.ar` registrado a nombre del cliente | ✅ Completada (08/12/2026) | Cliente / Kairós |
| 0. Respaldo inicial de Atlas | ✅ Omitido con autorización: solo datos de prueba, no se borran | — |
| 0. Atlas reactivado (estaba pausado por inactividad) | ✅ Resuelto; Render se recuperó | Kairós |
| 1. Zona en Cloudflare y delegación en NIC | ✅ Completada (08/12/2026); delegación verificada públicamente | Kairós |
| 2. Correcciones P0/P1 en la rama `fix/reactivacion-p0-p1` | ✅ Implementadas, verificadas en local y publicadas en GitHub (vista previa en Pages); sin merge | Kairós (código) |
| 3. Dominio en Pages, `www`, `api` en Render, HTTPS y Resend | ✅ DNS, HTTPS y redirecciones verificados (08/12/2026) · ⏳ confirmar *Verified* en Resend | Kairós (paneles) |
| 4. Push, Pull Request, merge y deploy | ⏸ Requiere autorización | Kairós |
| 5. Pruebas posdespliegue, monitoreo, redirección de pages.dev, HSTS | Pendiente | Kairós |

Recordatorio: **renovación anual del dominio** con avisos 60 y 15 días antes del vencimiento
(el incidente de 2026 se originó en un vencimiento).

## Modernización UI/UX (rama `feature/ui-ux-modernization`)

Implementada, aprobada por el cliente y probada en local. Falta publicar: ver la Etapa 6 de
[DEPLOYMENT.md](DEPLOYMENT.md).

## Pendiente después de la reactivación

### P2 — Calidad y rendimiento

- Favicons SVG de 170–300 KB → favicon liviano + `apple-touch-icon`; eliminar los no usados.
- Imagen Open Graph (`og:image`) para compartir en redes; `robots.txt` y `sitemap.xml`.
- Cloudflare Turnstile en el formulario si aparece spam pese al rate limit.
- CSP en `_headers` (requiere inventariar orígenes externos).
- Reemplazar `ts-node-dev` (sin mantenimiento, 3 vulnerabilidades moderadas solo de desarrollo) por `tsx`.
- Logo en las plantillas de email (requiere publicar una imagen en el sitio).
- Pruebas automatizadas del endpoint de contacto (node:test + supertest) y CI en GitHub Actions.
- Dependabot para parches de seguridad.

### P3 — Optimización futura

- Eliminar código muerto: `services/api.ts` y `contact.service.ts` vacíos, `IconPlaceholder`,
  bloques comentados.
- Quitar la dependencia directa `mongodb` (Mongoose ya la incluye) y opciones innecesarias del
  `tsconfig` del backend (`jsx`, `declaration`).
- Reactivar la sección Proyectos con contenido real (hoy usa imágenes de demostración).
- Prerenderizado de páginas para SEO, si el posicionamiento orgánico pasa a ser prioridad.
- Evaluar planes pagos (Render sin arranque en frío, Atlas con backups) según la demanda del cliente.
