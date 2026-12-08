# Auditoría técnica de IngArq

Fecha: 07–08/12/2026 · Realizada por Kairós.
Leyenda: ✅ verificado (ejecución o lectura de código) · 📋 relevado en los paneles · 🔎 hipótesis.

## 1. Resumen ejecutivo

IngArq es una web institucional (React SPA en Cloudflare Pages) con un formulario de contacto
servido por una API Express en Render, que guarda en MongoDB Atlas y envía emails con Resend.

Al iniciar la auditoría el sitio seguía publicado en `ingarq.pages.dev` ✅, pero:

- el dominio `ingarq.com.ar` estaba **vencido y libre** 📋✅;
- el clúster de Atlas estaba **pausado** y el backend se reiniciaba en bucle 📋;
- el dominio en Resend estaba en **Failed**, por lo que los emails no salían 📋 y el código no lo detectaba ✅;
- el backend tenía **inyección de HTML en emails**, posibilidad de **enviar correos a terceros**
  sin límite, **CORS abierto** y **dependencias con vulnerabilidades críticas** ✅.

No fue necesaria ninguna migración tecnológica: la arquitectura original es adecuada.

## 2. Arquitectura

```
Visitante ──► Cloudflare Pages (SPA) ──POST /api/contact──► Render (Express/TS)
                                                              ├─► MongoDB Atlas M0 (São Paulo)
                                                              └─► Resend
```

- El código local coincide exactamente con `master` (`0366932`) ✅.
- Render ejecutaba `2efada3`; los commits posteriores no tocan `backend/` ✅.
- El bundle de Pages coincide con un build de `master` y apunta a `ingarq-w8tq.onrender.com` ✅.
- El historial público del repositorio no contiene secretos ✅.

### Alternativas evaluadas

| Opción | Veredicto |
|---|---|
| **Pages + Render (original)** | ✅ Recomendada: ya desplegada, sitio sin arranque en frío, DNS/HTTPS/hosting en un panel, costo 0 |
| Render Static Site + Render | Válida, pero obliga a redesplegar el frontend sin beneficio |
| Express sirviendo el frontend | ❌ Todo el sitio sufriría el arranque en frío (78 s medidos) |
| Pages Functions / Workers | ❌ Reescritura innecesaria hoy |

## 3. Hallazgos y estado

| P | Hallazgo | Evidencia | Estado |
|---|---|---|---|
| P0 | Dominio vencido y libre | 📋 NIC + ✅ NXDOMAIN | ✅ Registrado y delegado a Cloudflare |
| P0 | Atlas pausado: `querySrv ENOTFOUND`, reinicios en bucle | 📋 logs de Render | ✅ Reactivado |
| P0 | Resend en Failed (dominio sin DNS) | 📋 | ⏳ Etapa 3.5 |
| P0 | Inyección de HTML y relay de correos | ✅ código | ✅ Corregido (rama) |
| P0 | Mongoose/Express/Zod con vulnerabilidades críticas y altas | ✅ `npm audit` | ✅ Corregido (rama) |
| P1 | CORS `*` y `X-Powered-By` en producción | ✅ respuesta real | ✅ Corregido (rama) |
| P1 | Sin rate limit ni honeypot en el servidor | ✅ | ✅ Corregido (rama) |
| P1 | Errores de Resend ignorados; envíos encadenados | ✅ | ✅ Corregido (rama) |
| P1 | `process.exit(1)` ante fallo de Mongo y log falso de conexión | ✅ probado | ✅ Corregido (rama) |
| P1 | Servidor caía al importar Resend sin API key | ✅ probado | ✅ Corregido (rama) |
| P1 | Límite 500 (front) vs 300 (back); errores crudos en inglés | ✅ | ✅ Corregido (rama) |
| P1 | Sin `/health`, sin Health Check Path; compila en cada arranque | ✅ 📋 | ✅ Código listo · ⏳ panel (Etapa 4) |
| P1 | `npm start` roto; Node sin fijar | ✅ | ✅ Corregido (rama) · ⏳ `NODE_VERSION` en paneles |
| P1 | Card/ServiceCard/Section ignoraban props (estilos y textos perdidos) | ✅ | ✅ Corregido (rama) |
| P1 | SEO base ausente (`lang="en"`, título "ingarq") | ✅ | ✅ Corregido (rama) |
| P1 | Documentación describía otro sistema | ✅ | ✅ Reescrita |
| P2 | Logo de 1,4 MB, favicons pesados, hero externo | ✅ build | Pendiente ([ROADMAP](ROADMAP.md)) |
| P2 | HTML anidado inválido, aria del menú, 404 básico | ✅ | Pendiente |
| P2 | Sin backups ni monitoreo | 📋 | ⏳ Etapa 5 |
| P3 | Código muerto, duplicaciones | ✅ | Pendiente |

## 4. Riesgos de los planes gratuitos

- **Render Free**: se duerme tras ~15 min sin tráfico; arranque en frío medido de **78 s**.
  Mitigado con aviso en el formulario, precalentamiento al abrir `/contacto` y monitor externo.
- **Atlas M0**: se pausa tras un período sin conexiones (ya ocurrió) y no tiene backups.
  Mitigado con el monitor a `/ready` (hace ping a la base) y `mongodump` periódico.

## 5. Criterios de aceptación

- [ ] `https://ingarq.com.ar` con certificado válido; `www` y `pages.dev` redirigen con 301.
- [ ] El formulario guarda la consulta y entrega aviso y confirmación (Resend *Verified*).
- [ ] SPF, DKIM y DMARC en PASS.
- [x] 0 vulnerabilidades críticas/altas en dependencias de producción (rama).
- [x] CORS restringido, rate limit, entradas escapadas, errores sin detalles internos (rama).
- [ ] `/health` y `/ready` en 200 en producción; Health Check Path configurado; monitor activo.
- [x] Node fijado en el código; `npm start` funcional · [ ] `NODE_VERSION` en Render y Pages.
- [ ] Lighthouse móvil ≥ 90 en Accesibilidad, Buenas prácticas y SEO; Rendimiento ≥ 80.
- [x] Documentación actualizada.

## 6. Mantenimiento preventivo

| Frecuencia | Tarea |
|---|---|
| Continua | Monitor de disponibilidad con alerta por email |
| Mensual | `npm audit` y parches menores; revisar logs de Render y estado del dominio en Resend |
| Mensual/trimestral | `mongodump` guardado fuera de Atlas |
| Anual | Renovación del dominio (avisos 60 y 15 días antes) |
| Semestral | Revisar versión LTS de Node y condiciones de los planes Free |
