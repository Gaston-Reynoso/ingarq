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

> **Estado (08/12/2026), verificado públicamente:** 3.1 a 3.4 ✅ completos. 3.5: los registros
> SPF, DKIM, MX (`sa-east-1`) y DMARC están publicados ✅; falta confirmar *Verified* en Resend y
> desactivar el tracking. DNSSEC y HSTS quedan para la Etapa 5.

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

Rama: `fix/reactivacion-p0-p1` (6 commits sobre `master` `0366932`). Vista previa:
<https://fix-reactivacion-p0-p1.ingarq.pages.dev>.

**Principio:** primero se cargan las variables (no rompen nada porque el código actual las
ignora); después se hace el merge, que despliega solo; recién entonces se cambian los comandos de
Render. Cada paso se puede revertir sin depender del siguiente.

### 4.0 Condiciones previas (todas obligatorias)

- [ ] Resend muestra `ingarq.com.ar` como **Verified**; click tracking y open tracking desactivados.
- [ ] Definida la dirección de `FROM_EMAIL` en `ingarq.com.ar` (por ejemplo `IngArq <no-reply@ingarq.com.ar>`).
- [ ] Decidido `REPLY_TO_EMAIL` (o se deja vacía).
- [ ] Pull Request revisado.
- [ ] Horario de poco tráfico y 30 minutos disponibles para seguir los logs.

### 4.1 Render: variables de entorno (sin desplegar código)

Render → servicio `ingarq` → **Environment** → **Edit**:

| Variable | Acción | Valor |
|---|---|---|
| `ALLOWED_ORIGINS` | agregar | `https://ingarq.com.ar,https://www.ingarq.com.ar,https://ingarq.pages.dev` |
| `NODE_VERSION` | agregar | `24` |
| `MONGO_DB_NAME` | agregar | `IngArq` |
| `ENABLE_AUTOREPLY` | agregar | `true` |
| `FROM_EMAIL` | actualizar | dirección en `ingarq.com.ar` |
| `REPLY_TO_EMAIL` | agregar (opcional) | casilla que recibe las respuestas |
| `DEV_MODE`, `MONGO_URI`, `RESEND_API_KEY`, `ADMIN_EMAIL` | sin cambios | — |

Guardá con **Save only** si el panel lo ofrece. Si redespliega igual, no pasa nada: vuelve a
desplegar `2efada3`, que ignora las variables nuevas.

> **`ALLOWED_ORIGINS` es obligatoria antes del merge.** Sin ella, el código nuevo no arranca en
> producción: se detiene antes de abrir el puerto y avisa qué falta. Render marca ese deploy como
> fallido y **sigue sirviendo la versión anterior**, así que el error es seguro, pero frena el deploy.

### 4.2 Cloudflare Pages: variables (sin desplegar)

Workers & Pages → `ingarq` → **Settings** → **Variables and Secrets**, en **Production** y en **Preview**:

| Variable | Valor |
|---|---|
| `VITE_BACKEND_URL` | `https://api.ingarq.com.ar` (sin barra final) — ver nota |
| `NODE_VERSION` | `22` (con `24` el build de Pages falló el 08/12/2026) |

> **Estado real (08/12/2026):** Production sigue con `VITE_BACKEND_URL=https://ingarq-w8tq.onrender.com`,
> por decisión del cliente. Funciona porque es el mismo servicio y CORS acepta el origen del sitio.
> Si se recrea el servicio de Render, su URL cambia: hay que actualizar esta variable y hacer
> **Retry** del deploy (mover el CNAME de `api` no alcanza). Para pasar al dominio propio basta
> con cambiar la variable a `https://api.ingarq.com.ar` y reintentar.

Cambiar una variable **no** modifica el sitio publicado: se aplica en el próximo build, que es el
que dispara el merge.

### 4.3 Pull Request y merge

1. Abrir el PR `fix/reactivacion-p0-p1` → `master` y revisar el diff.
2. Merge con **Create a merge commit** (conserva los 6 commits por bloque y permite revertir todo
   de una sola vez).
3. El merge dispara dos despliegues automáticos:
   - **Render** (el commit toca `backend/`), con los comandos que tenga configurados en ese momento.
   - **Pages** (producción), con las variables del paso 4.2.

> ⚠️ **Incidente del 08/12/2026:** con el Start Command viejo (`npm run build && node ./dist/server.js`),
> TypeScript se compilaba **dentro de la instancia Free (512 MB)**. Con las dependencias actualizadas,
> `tsc` necesita unos 350 MB de heap (antes, unos 250 MB) y el deploy falló con
> `JavaScript heap out of memory` (exit 134). Render mantuvo la versión anterior y no hubo corte.
> La prueba local no lo detectó porque corrió sin ese límite de memoria. **Por eso los comandos del
> paso 4.5 tienen que estar configurados antes de cualquier deploy de este código.**

### 4.4 Verificación inmediata (primeros 10 minutos)

En **Render → Logs** deben aparecer:

```
[server] Escuchando en el puerto 10000 (production)
[db] Conectado a MongoDB (base: IngArq)
```

Si aparece `[config] Variables de entorno inválidas o faltantes`, corregí la variable indicada y
volvé a desplegar el mismo commit (Manual Deploy).

```powershell
curl.exe -s https://api.ingarq.com.ar/health
curl.exe -s https://api.ingarq.com.ar/ready
curl.exe -sI -X OPTIONS -H "Origin: https://ingarq.com.ar" -H "Access-Control-Request-Method: POST" https://api.ingarq.com.ar/api/contact
curl.exe -s https://ingarq.com.ar/ | Select-String "Córdoba"
```

Esperado: `{"status":"ok"}`, `{"status":"ready","database":"up"}`,
`access-control-allow-origin: https://ingarq.com.ar` y el título nuevo del sitio.

### 4.5 Render: separar compilación y arranque (obligatorio)

Render → **Settings** → **Build & Deploy** (la compilación pasa al entorno de build y la instancia
solo ejecuta el JavaScript ya compilado, unos 80 MB):

| Campo | Antes | Después |
|---|---|---|
| Build Command | `npm install` | `npm ci && npm run build` |
| Start Command | `npm run build && node ./dist/server.js` | `node dist/server.js` |
| Health Check Path | (vacío) | `/health` |

Luego **Manual Deploy → Deploy latest commit** y repetir las comprobaciones de 4.4.

- **`node dist/server.js` y no `npm start`:** funciona igual con el código nuevo y con el viejo,
  cuyo script `start` estaba roto. Así, un rollback a `2efada3` no falla por el Start Command.
  Además, la señal SIGTERM llega directo a Node, sin pasar por npm.
- **`npm ci`:** instala exactamente lo que dice el lockfile. Las dependencias de desarrollo
  (TypeScript) se instalan porque `NODE_ENV` no está definida en Render.
- **Health Check Path:** Render solo manda tráfico a la versión nueva cuando `/health` responde 200.
  Eso evita cortes durante los deploys.

### 4.6 Prueba funcional (con autorización: crea un registro y envía emails)

1. Enviar una consulta real desde <https://ingarq.com.ar/contacto>.
2. Llega el aviso a `ADMIN_EMAIL`, y "Responder" apunta al visitante.
3. Llega la confirmación. En el correo, "Mostrar original" debe dar **SPF, DKIM y DMARC = PASS**.
4. En Atlas → `IngArq.contacts`: el documento tiene `adminNotified: true` y `autoreplySent: true`.

### 4.7 Rollback

**Cuándo hacerlo:** `/health` no responde 200 cinco minutos después del deploy, el sitio no carga
o el formulario devuelve errores 5xx.

| Pieza | Cómo | Tiempo |
|---|---|---|
| Frontend | Pages → **Deployments** → deploy de producción anterior → **Rollback to this deployment** | inmediato, sin rebuild |
| Backend | Render → **Events** → deploy anterior exitoso (`2efada3`) → **Rollback** | ~1–3 min |
| Comandos de Render | Volver a los valores "Antes" de 4.5 (solo si el problema aparece después de 4.5) | — |
| Variables | No hace falta tocarlas: la versión anterior las ignora | — |
| DNS | Sin cambios en esta etapa | — |

**Compatibilidad cruzada** (permite revertir solo una pieza):

- *Frontend viejo + backend nuevo:* compatible. El frontend viejo llama a `ingarq-w8tq.onrender.com`,
  que es el mismo servicio. El origen `https://ingarq.com.ar` está en `ALLOWED_ORIGINS`, el campo
  `phone` se ignora y la respuesta `{ ok: true }` es la que espera.
  ⚠️ Mensajes de más de 1000 caracteres: el frontend viejo permite hasta 500, así que no ocurre.
- *Frontend nuevo + backend viejo:* compatible (el backend viejo tiene CORS abierto). Pero un
  mensaje de 301 a 1000 caracteres falla con el límite viejo de 300.

**Si el rollback va a durar:** revertir el merge en GitHub con un PR de *Revert* para que `master`
coincida con lo publicado. Ese revert dispara de nuevo el despliegue automático.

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

## Etapa 6 — Publicación de la modernización UI/UX

> **Publicada el 09/12/2026** con el PR #3 (merge `322c630`). Deploy de Pages:
> `6c68611f-7b84-41a5-86f8-e438325ee409`. Rutas, redirecciones, API y CORS verificados.

Rama `feature/ui-ux-modernization` → `master`. Solo cambia el frontend y la documentación: no hay
dependencias, variables, `_headers` ni código del backend nuevos.

**Versión estable de partida:** `26bc7d9`. El bundle publicado (`index-CxoV-7M8.js`) coincide con el
build de ese commit usando `VITE_BACKEND_URL=https://ingarq-w8tq.onrender.com` (verificado el
09/12/2026). Deploy de Pages: `06b3f05f-a301-4b8a-8cec-effcda4d8bf1`.

### Vista previa

Al subir la rama, Pages genera una vista previa pública (con `noindex`). El entorno *Preview* no tiene
`VITE_BACKEND_URL` (verificado el 09/12/2026), así que **el formulario no envía**: avisa que no está
disponible. Sirve para probar en teléfonos todo lo demás.

### Publicar

1. Confirmar en Pages y en Render el deploy activo y anotarlo.
2. Revisar el Pull Request y la vista previa.
3. Merge con **Create a merge commit**.
4. Seguir el deploy de producción en Pages. Render no debería redesplegar (nada cambia en
   `backend/`); confirmarlo en **Events**.

### Verificar

```powershell
curl.exe -sI https://ingarq.com.ar/servicios
curl.exe -sI https://www.ingarq.com.ar/
curl.exe -s https://api.ingarq.com.ar/health
curl.exe -s https://api.ingarq.com.ar/ready
```

Luego, en el navegador y en un teléfono: todas las rutas y su recarga, Atrás y Adelante, menú móvil,
modo claro y oscuro, consola sin errores. La prueba real del formulario necesita autorización aparte.

### Rollback

**Criterios:** el sitio no carga, una ruta queda en blanco, el menú móvil no abre o no cierra, hay
errores generalizados de JavaScript, el formulario deja de enviar, aparecen errores 5xx o una
regresión grave de rendimiento o accesibilidad.

1. Pages → **Deployments** → deploy de producción de `26bc7d9` → **Rollback to this deployment**
   (inmediato, sin rebuild).
2. Abrir un PR con `git revert -m 1 <commit-de-merge>` para que `master` coincida con lo publicado.
   Dispara un deploy equivalente a la versión anterior.

El backend no se toca. El frontend anterior y el nuevo usan los mismos endpoints. No se borran
deploys ni datos.

## Costos

| Concepto | Hoy | Nota |
|---|---|---|
| Cloudflare (DNS, Pages, redirecciones) | US$ 0 | plan Free |
| Render Web Service | US$ 0 | Free: se duerme tras ~15 min sin tráfico; arranque en frío medido: 78 s |
| MongoDB Atlas | US$ 0 | M0: sin backups, se pausa por inactividad |
| Resend | US$ 0 | plan Free 🔎 (verificar límites vigentes) |
| Dominio `.com.ar` | arancel anual de NIC Argentina 🔎 | **renovación anual: agendar recordatorios** |
| Futuro opcional | plan pago de Render (sin arranque en frío) y de Atlas (backups) 🔎 | solo si el cliente lo requiere |
