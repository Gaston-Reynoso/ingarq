# Changelog

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/).

## [Sin publicar]

### Agregado
- `sitemap.xml` con las cuatro páginas públicas y `robots.txt` que lo referencia.

### Corregido
- El HTML inicial ya no declara la portada como canónica de todas las rutas; cada página define la suya.

## 2026-12-09 — Modernización UI/UX

### Agregado
- Aparición discreta de títulos y tarjetas al hacer scroll, entrada del hero y elevación de las
  tarjetas de la portada; todo se desactiva con `prefers-reduced-motion`.
- Formulario de contacto: indicador de envío, avisos de éxito y error con ícono, enlace a WhatsApp
  cuando el envío falla, foco en el primer campo inválido y campos de solo lectura mientras se envía.
  Si se agota el tiempo de espera, avisa que el mensaje pudo haber llegado antes de reenviarlo.
- Transición de entrada al cambiar de página (CSS, 240 ms; se omite con `prefers-reduced-motion`).
- Al navegar se empieza arriba y con Atrás y Adelante se recupera la posición anterior.
- El foco pasa al contenido al cambiar de página.

### Corregido
- Servicios: "Consultar servicio" ya no recarga todo el sitio.
- Header: vuelve a quedar fijo (el `overflow-x: hidden` en `html` y `body` anulaba `position: sticky`).
- Menú móvil: ya no se desplaza con el header; se cierra con Escape, tocando fuera, al navegar y al
  pasar a escritorio; bloquea el scroll, gestiona el foco, tiene atributos ARIA, ícono de cierre,
  indicador de ruta activa y entra completo con el teléfono en horizontal.
- Footer y header: margen lateral y sin desborde horizontal en pantallas angostas.

### Eliminado
- Componente `DropdownItem` y sus estilos (sin uso).

### Cambiado
- Nueva paleta del sitio ("Ingeniería corporativa": azul profundo y dorado) con modo claro y
  oscuro, y botón de cambio en el header. En la primera visita se usa la preferencia del dispositivo.
  El diseño anterior se conserva con `data-palette="actual"` en `frontend/index.html`, también con
  ambos modos (ver `frontend/src/styles/palettes.css`).
- Cada página tiene su título principal, descripción y URL canónica; la página 404 usa el diseño del
  sitio y pide no ser indexada.
- Formulario de contacto con etiquetas visibles; el botón de WhatsApp ya no tapa enlaces del pie.
- El header usa una copia de 14 KB del logo (antes 1,4 MB); el original se conserva.
- Inicio: la foto externa de la portada se reemplaza por un dibujo propio de plano técnico (con
  versión para pantallas angostas), la portada ocupa la pantalla sin contar el header y el título ya
  no recorta las letras. El diseño "actual" conserva la fotografía.
- Inicio: los cuatro servicios se muestran en 2 × 2 (una columna en teléfonos).
- Modo claro más contrastado: franja de título en Servicios y Nosotros, fondo gris azulado, tarjetas
  con borde, sombra y filo dorado, y franjas alternadas en Inicio. Margen lateral en móvil en esas
  páginas.
- Corregido el estado hover de "Contacto" en el menú y de "Consultar servicio" (el texto perdía contraste).
- Colores centralizados como variables `--color-*` en `variables.css`, sin cambios visibles en
  Chromium. Se corrigen las referencias a variables inexistentes; el fondo `#121212` queda fijado
  en lugar de depender del navegador.

## 2026-12-09 — Ajustes posteriores a la reactivación (PR #2, `26bc7d9`)

### Cambiado
- Formulario de contacto: el aviso que aparece si el envío demora más de 5 s ahora dice solo
  "Enviando…" (antes avisaba que el servidor se estaba activando).

### Documentación
- DEPLOYMENT.md: la compilación en Render debe hacerse en el Build Command. Compilar en el arranque
  agota la memoria de la instancia Free (incidente del 08/12/2026, sin corte de servicio).
- DEPLOYMENT.md: Pages usa `NODE_VERSION=22` (con 24 falló el build) y Production apunta a la
  URL de Render por decisión del cliente.

## 2026-12-08 — Reactivación (PR #1, `c776838`)

### Seguridad
- Dependencias del backend actualizadas dentro de la misma versión mayor (mongoose 9.13,
  express 5.3, zod 4.6, resend 6.42): 0 vulnerabilidades en producción (antes 9, 2 críticas).
- Frontend: react-router-dom 7.18 y `npm audit fix`: 0 vulnerabilidades.
- Escapado de HTML en los emails; la confirmación al visitante ya no puede llevar contenido arbitrario.
- CORS restringido a `ALLOWED_ORIGINS` (antes abierto a cualquier origen).
- helmet, sin `X-Powered-By`, cuerpo JSON limitado a 10 KB.
- Rate limit: 100 peticiones / 15 min en la API y 5 envíos aceptados / 15 min en el formulario.
- Honeypot validado en el servidor.
- Cabeceras de seguridad en Cloudflare Pages (`public/_headers`).

### Agregado
- `GET /health` (liveness) y `GET /ready` (ping a MongoDB).
- Validación de variables de entorno al arrancar (`config/env.ts`).
- Campos `adminNotified` y `autoreplySent` en las consultas guardadas.
- Variables nuevas: `ALLOWED_ORIGINS`, `MONGO_DB_NAME`, `REPLY_TO_EMAIL`, `ENABLE_AUTOREPLY`.
- Aviso de "servidor activándose" y precalentamiento del backend en `/contacto`.
- SEO base: `lang="es"`, título, descripción, canonical y Open Graph.
- Documentación: README, `.env.example`, `docs/AUDIT.md`, `docs/DEPLOYMENT.md`, `docs/ROADMAP.md`.
- `engines` (Node ≥ 20.19), `.nvmrc` (24) y `.gitattributes` (LF).

### Corregido
- Script `npm start` roto (`node./dist/server.js`).
- El backend ya no muere si MongoDB no responde: reintenta y `/ready` informa el estado.
- Eliminado el log falso "Conectado a MongoDB".
- El servidor ya no se cae al arrancar si falta la API key de Resend; se revisan los errores de envío.
- El aviso al admin se envía aunque falle la confirmación al visitante.
- Límite del mensaje unificado en 10–1000 caracteres (antes 500 en el frontend y 300 en el backend).
- Errores del formulario en español y por campo (antes JSON crudo de Zod en inglés).
- `Card` ignoraba `className`, `ServiceCard` no mostraba el texto en la home y `Section` ignoraba `subtitle`.
- Logo roto en el email de confirmación; fecha en hora de Córdoba.
- `.gitignore` del backend (`dsit` → `dist`); lint sin errores.

### Cambiado
- La base se fija con `MONGO_DB_NAME` (por defecto `IngArq`) para no escribir en `test`.
- El honeypot pasa de `phone` a `website` (Chrome podía autocompletar "phone").
- `POST /api/contact` responde `201 { ok: true }` sin devolver el documento.
- Cierre ordenado ante `SIGTERM`.

## 2026-08-02 — `0366932`
Último estado previo a la reactivación (README). Backend desplegado en Render: `2efada3` (2026-03-11).
