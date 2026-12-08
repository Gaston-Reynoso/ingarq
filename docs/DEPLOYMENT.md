# Despliegue de IngArq

Guía operativa de la infraestructura: Cloudflare (DNS, HTTPS, Pages), Render (API),
MongoDB Atlas y Resend. **Ningún paso de producción se ejecuta sin autorización expresa.**

Leyenda: ✅ verificado · 🔎 verificar en el panel al hacerlo.

## Inventario

| Pieza | Dónde | Detalle |
|---|---|---|
| Dominio | NIC Argentina | `ingarq.com.ar`, a nombre del cliente. Delegado a `darwin.ns.cloudflare.com` y `joselyn.ns.cloudflare.com` ✅ |
| DNS / HTTPS | Cloudflare (Free) | Misma cuenta que el proyecto de Pages |
| Frontend | Cloudflare Pages, proyecto `ingarq` | `https://ingarq.pages.dev`, raíz `frontend/` 🔎 |
| Backend | Render, Web Service `ingarq` (Free, Oregon) | `https://ingarq-w8tq.onrender.com`, raíz `backend/`, rama `master`, Auto-Deploy On Commit |
| Base de datos | MongoDB Atlas M0 (São Paulo) | `Cluster0`, base `IngArq` |
| Email | Resend | Dominio `ingarq.com.ar` (requiere verificación DNS) |

> **Auto-Deploy de Render:** con `Root Directory: backend`, Render solo redespliega cuando un
> commit toca `backend/`. Pages redespliega con cualquier commit a `master` 🔎.

---

## Etapa 3 — Dominios, HTTPS y correo

Orden recomendado: 3.1 → 3.2 → 3.3 → 3.4 → 3.5. Los pasos 3.4 y 3.5 son independientes entre sí.
Ninguno cambia código ni hace deploys.

### 3.1 HTTPS base en Cloudflare

Cloudflare → `ingarq.com.ar` → **SSL/TLS**:

1. **Overview** → modo de cifrado **Full (strict)**. Si aparece "Automatic SSL/TLS", elegí
   *Custom* → *Full (strict)*. **Nunca "Flexible"**: genera bucles de redirección.
2. **Edge Certificates**:
   - **Always Use HTTPS**: On.
   - **Minimum TLS Version**: TLS 1.2.
   - **Automatic HTTPS Rewrites**: On.
   - **HSTS**: **todavía no**. Se activa al final (Etapa 5) cuando todo esté estable: una vez
     activado, los navegadores recuerdan la regla por meses y es difícil revertirlo.
3. **No crear registros CAA.** Si algún día se agregan, deben permitir las autoridades que usan
   Cloudflare y Render (Let's Encrypt y Google Trust Services) o Render no podrá emitir su certificado.

### 3.2 Dominio principal en Cloudflare Pages

> El registro DNS del dominio principal **lo crea Pages**. No lo crees a mano antes:
> un CNAME manual sin asociar el dominio en Pages produce error 522.

1. Cloudflare → **Workers & Pages** → proyecto `ingarq` → **Custom domains** → **Set up a custom domain**.
2. Escribí `ingarq.com.ar` → **Continue** → **Activate domain**.
3. Cloudflare crea solo un registro `CNAME ingarq.com.ar → ingarq.pages.dev` (proxied, nube naranja).
4. Esperá a que el estado pase a **Active** (certificado emitido; suele tardar minutos).
5. Verificación:
   ```powershell
   curl.exe -sI https://ingarq.com.ar/servicios
   ```
   Debe responder `HTTP/2 200`.

### 3.3 `www` → dominio principal (redirección 301)

1. **DNS** → **Records** → **Add record**:
   - Type `CNAME` · Name `www` · Target `ingarq.com.ar` · Proxy status **Proxied** (naranja).
   - (Tiene que estar proxied para que la regla de redirección se ejecute.)
2. **Rules** → **Redirect Rules** → **Create rule** (o la plantilla *Redirect from WWW to root*):
   - If: *Hostname* equals `www.ingarq.com.ar`
   - Then: *Dynamic* → `concat("https://ingarq.com.ar", http.request.uri.path)`
   - Status code **301** · **Preserve query string** activado.
3. Verificación:
   ```powershell
   curl.exe -sI "https://www.ingarq.com.ar/servicios?x=1"
   ```
   Debe responder `301` con `location: https://ingarq.com.ar/servicios?x=1`.

No agregues `www` como custom domain en Pages: con la redirección alcanza y se evita contenido duplicado.

### 3.4 Subdominio `api` en Render

1. Render → servicio `ingarq` → **Settings** → **Custom Domains** → **Add Custom Domain** →
   `api.ingarq.com.ar` → Save. 🔎 Confirmá que el plan Free lo permite (Render lo indica ahí mismo).
2. Render muestra el destino: `CNAME api.ingarq.com.ar → ingarq-w8tq.onrender.com`.
3. Cloudflare → **DNS** → **Add record**:
   - Type `CNAME` · Name `api` · Target `ingarq-w8tq.onrender.com`
   - Proxy status **DNS only** (nube **gris**).
4. Render → **Verify**. Esperá "Certificate issued" (minutos).
5. Verificación (el servicio puede tardar ~1 min si estaba dormido):
   ```powershell
   curl.exe -s -m 120 https://api.ingarq.com.ar/
   ```
   Con el código actual de producción responde un 404 de Express ("Cannot GET /"): eso confirma
   que el dominio llega al servicio. Después del deploy de la rama, usar `/health`.

**Por qué nube gris en `api`:**
- Render emite y renueva su propio certificado; con proxy naranja la validación puede fallar.
- El rate limit del backend identifica al visitante por IP confiando en **un** proxy (el de Render).
  Con el proxy de Cloudflare delante, todos los visitantes aparecerían con IPs de Cloudflare.
- No hay beneficio de caché: la API no es cacheable.

### 3.5 Verificación del dominio en Resend

1. Resend → **Domains** → `ingarq.com.ar` (hoy en estado *Failed*). Abrilo para ver los registros.
   Normalmente son (los **valores exactos salen del panel**, copialos con el botón de copiar):

   | Tipo | Nombre | Valor | Prioridad |
   |---|---|---|---|
   | MX | `send` | `feedback-smtp.<región>.amazonses.com` | 10 |
   | TXT | `send` | `v=spf1 include:amazonses.com ~all` | — |
   | TXT | `resend._domainkey` | `p=MIGfMA0…` (clave DKIM, larga) | — |

2. Cloudflare → **DNS** → **Add record** por cada uno.
   - En *Name* poné solo `send` o `resend._domainkey`: Cloudflare agrega `.ingarq.com.ar` solo.
   - TXT y MX no se pueden proxiar (quedan *DNS only*), es lo correcto.
3. Agregá DMARC (recomendado; empieza en modo observación):
   - Type `TXT` · Name `_dmarc` · Content `v=DMARC1; p=none;`
4. Resend → **Verify DNS Records** (o *Restart verification*). Puede tardar de minutos a unas horas.
5. En la configuración del dominio en Resend dejá **Click tracking** y **Open tracking** desactivados
   (reescriben links y agregan píxeles; no aportan para este formulario).
6. Si el panel no permite reverificar el dominio viejo, la alternativa es eliminarlo y volver a
   agregarlo (genera una DKIM nueva). **No lo hagas sin aprobación.** La API key no se ve afectada.

Cuando el dominio quede **Verified**, `FROM_EMAIL` en Render tiene que usar ese dominio, por ejemplo
`IngArq <no-reply@ingarq.com.ar>`.

> **Correo entrante:** el dominio no tiene buzones (no hay MX en la raíz). Si un visitante responde
> la confirmación automática, la respuesta va a `REPLY_TO_EMAIL` si está configurada; si no, a
> `FROM_EMAIL`, que no existe. Opciones: configurar `REPLY_TO_EMAIL` con la casilla del estudio, o
> activar Cloudflare **Email Routing** (gratis) para `contacto@ingarq.com.ar`. Decisión del cliente.

### 3.6 Más adelante (Etapa 5)

- **`ingarq.pages.dev` → `ingarq.com.ar`**: Cloudflare → **Bulk Redirects**. Origen
  `ingarq.pages.dev`, destino `https://ingarq.com.ar`, 301, *Preserve path suffix* y
  *Preserve query string* activados, **Include subdomains desactivado** (mantiene las URLs de
  vista previa `*.ingarq.pages.dev`). Hacerlo recién después del deploy y de las pruebas.
- **HSTS** (ver 3.1).
- **DNSSEC**: Cloudflare → DNS → Settings → Enable DNSSEC y cargar el registro DS en NIC Argentina
  🔎 (confirmar que NIC lo admite para `.com.ar`).

---

## Etapa 4 — Deploy de la rama de reactivación (requiere autorización)

### 4.1 Antes del merge

1. **Render → Environment** (elegí *Save* sin redeploy si lo ofrece; el código actual las ignora):

   | Variable | Valor |
   |---|---|
   | `ALLOWED_ORIGINS` | `https://ingarq.com.ar,https://www.ingarq.com.ar,https://ingarq.pages.dev` |
   | `NODE_VERSION` | `24` |
   | `MONGO_DB_NAME` | `IngArq` (opcional; es el valor por defecto) |
   | `ENABLE_AUTOREPLY` | `true` |
   | `REPLY_TO_EMAIL` | opcional (ver 3.5) |
   | `FROM_EMAIL` | dirección en `ingarq.com.ar`, cuando Resend esté *Verified* |

   `DEV_MODE=production`, `MONGO_URI`, `RESEND_API_KEY` y `ADMIN_EMAIL` ya existen.
   **`ALLOWED_ORIGINS` tiene que estar cargada antes del merge**: sin ella, el backend nuevo no arranca
   en producción (falla de forma segura y Render mantiene la versión anterior).

2. **Cloudflare Pages → Settings → Variables and Secrets** (en *Production* **y** *Preview*):
   - `NODE_VERSION` = `24`
   - `VITE_BACKEND_URL` = `https://api.ingarq.com.ar` (cuando 3.4 esté verificado; mientras tanto
     se mantiene `https://ingarq-w8tq.onrender.com`).

3. **Vista previa opcional:** al hacer push de la rama, Pages genera una URL de vista previa
   (`<rama>.ingarq.pages.dev`). El backend de producción todavía tiene CORS abierto, así que la
   vista previa funciona contra él. Render no tiene previews (están desactivadas): el backend se
   prueba en local.

### 4.2 Merge y deploy

1. Merge de `fix/reactivacion-p0-p1` a `master` (Pull Request revisado).
2. Render despliega solo (el commit toca `backend/`). El Start Command actual
   (`npm run build && node ./dist/server.js`) **sigue funcionando** con el código nuevo.
3. Pages despliega solo el frontend.
4. Comprobar `https://api.ingarq.com.ar/health` → `{"status":"ok"}` y `/ready` → `{"status":"ready"}`.

### 4.3 Separar compilación y arranque en Render

Render → **Settings** → **Build & Deploy**:

| Campo | Valor nuevo | Por qué |
|---|---|---|
| Build Command | `npm ci && npm run build` | instala exactamente el lockfile y compila **durante el deploy** |
| Start Command | `npm start` | arranca más rápido (sin compilar en cada arranque en frío) |
| Health Check Path | `/health` | Render solo pasa tráfico a la versión nueva si responde |

Luego **Manual Deploy → Deploy latest commit**.

### 4.4 Rollback

- Render → **Events** → deploy anterior → **Rollback**.
- Pages → **Deployments** → deploy anterior → **Rollback to this deployment**.
- Las variables nuevas no rompen la versión anterior (las ignora).

---

## Etapa 5 — Posdespliegue

### Pruebas (con autorización; las de formulario crean registros y envían emails)

1. `/`, `/servicios`, `/sobre`, `/contacto` y una ruta inexistente, también recargando la página.
2. `https://www.ingarq.com.ar` y `https://ingarq.pages.dev` redirigen al dominio principal.
3. Envío válido: llega el aviso a `ADMIN_EMAIL` (con Reply-To al visitante) y la confirmación.
   En Atlas, el documento tiene `adminNotified: true` y `autoreplySent: true`.
4. En el email recibido → "Mostrar original": SPF, DKIM y DMARC en **PASS**.
5. Datos inválidos: mensajes en español por campo. HTML en el nombre: llega como texto.
6. Sexto envío aceptado en 15 min desde la misma IP: `429`.
7. Primer envío con el backend dormido: aparece el aviso de espera y el envío termina bien.
8. Lighthouse móvil y escritorio.

### Monitoreo (gratis)

- Monitor HTTP (por ejemplo UptimeRobot) a `https://api.ingarq.com.ar/ready`, cada 10 min,
  con alerta por email. Mantiene activo el clúster de Atlas (que se pausa tras un período sin
  conexiones) y reduce los arranques en frío. 🔎 Revisar las condiciones del plan Free de Render
  sobre uso continuo (750 h/mes alcanzan para un servicio 24/7).
- Monitor a `https://ingarq.com.ar`.

### Respaldo de la base

Atlas M0 no incluye backups. Respaldo manual (requiere [MongoDB Database Tools](https://www.mongodb.com/try/download/database-tools)):

```powershell
$env:MONGO_URI = "<pegar la URI; no guardarla en archivos del repo>"
mongodump --uri $env:MONGO_URI --db IngArq --out ".\backup-$(Get-Date -Format yyyy-MM-dd)"
Remove-Item Env:MONGO_URI
```

## Costos

| Concepto | Hoy | Nota |
|---|---|---|
| Cloudflare (DNS, Pages, redirecciones) | US$ 0 | plan Free |
| Render Web Service | US$ 0 | Free: se duerme tras ~15 min sin tráfico; arranque en frío medido: 78 s |
| MongoDB Atlas | US$ 0 | M0: sin backups, se pausa por inactividad |
| Resend | US$ 0 | plan Free 🔎 (verificar límites vigentes) |
| Dominio `.com.ar` | arancel anual de NIC Argentina 🔎 | **renovación anual: agendar recordatorios** |
| Futuro opcional | plan pago de Render (sin arranque en frío) y de Atlas (backups) 🔎 | solo si el cliente lo requiere |
