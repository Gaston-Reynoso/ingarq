# IngArq — Sitio web

Sitio institucional de **IngArq**, estudio de ingeniería y arquitectura de Córdoba, Argentina.
Proyecto mantenido por **Kairós**, estudio de soluciones digitales.

- Sitio: <https://ingarq.com.ar> (hoy también disponible en <https://ingarq.pages.dev>)
- API: <https://api.ingarq.com.ar> (hoy en <https://ingarq-w8tq.onrender.com>)

## Qué hace

Es una web informativa de cinco secciones (Inicio, Servicios, Nosotros, Contacto y 404)
con un **formulario de contacto**. Cada consulta:

1. se valida en el navegador y otra vez en el servidor;
2. se guarda en MongoDB;
3. genera un aviso por email al estudio (con *Reply-To* al visitante);
4. envía una confirmación automática al visitante (opcional).

También tiene un botón flotante de WhatsApp y un botón para alternar entre modo claro y oscuro.

## Arquitectura

```
Visitante ──► ingarq.com.ar        Cloudflare Pages (React SPA, CDN, sin arranque en frío)
                 │ POST /api/contact
                 ▼
              api.ingarq.com.ar    Render Web Service (Node + Express + TypeScript)
                 ├──► MongoDB Atlas (base IngArq, colección contacts)
                 └──► Resend (emails desde ingarq.com.ar)
DNS, HTTPS y redirecciones: Cloudflare · Dominio: NIC Argentina
```

| Capa | Tecnología |
|---|---|
| Frontend | React 19, React Router 7, Vite 7, lucide-react |
| Backend | Node ≥ 20.19 (recomendado 24 LTS), Express 5, TypeScript 5, Zod 4, helmet, express-rate-limit |
| Datos | MongoDB Atlas + Mongoose 9 |
| Email | Resend |

## Estructura

```
├── backend/                 API (carpeta raíz del servicio en Render)
│   └── src/
│       ├── config/          env.ts (variables validadas) y db.ts (conexión con reintentos)
│       ├── controllers/     lógica del formulario de contacto
│       ├── emails/          plantillas HTML (todo dato del usuario se escapa)
│       ├── middlewares/     rate limit y manejo de errores
│       ├── models/          modelo Contact (Mongoose)
│       ├── routes/          /api/contact, /health, /ready
│       ├── utils/           envío de email y escapado de HTML
│       └── validators/      esquema Zod del formulario
├── frontend/                SPA (carpeta raíz del proyecto en Cloudflare Pages)
│   ├── public/              favicons y _headers (cabeceras de Pages)
│   └── src/                 pages, components, layouts, routes, styles
└── docs/                    AUDIT.md, DEPLOYMENT.md, DISENO.md, ROADMAP.md
```

## Desarrollo local

Requisitos: Node 24 (o ≥ 20.19) y, opcionalmente, MongoDB local en `localhost:27017`.

```powershell
# Backend
cd backend
npm install
copy .env.example .env   # completar solo lo necesario; en desarrollo casi todo tiene valor por defecto
npm run dev              # http://localhost:4000

# Frontend (otra terminal)
cd frontend
npm install
npm run dev              # http://localhost:5173
```

Sin `RESEND_API_KEY`, en desarrollo los emails **no se envían**: se muestran en la consola del backend.

### Scripts

| Carpeta | Script | Qué hace |
|---|---|---|
| backend | `npm run dev` | servidor con recarga automática |
| backend | `npm run build` | compila TypeScript a `dist/` |
| backend | `npm start` | ejecuta `dist/server.js` (producción) |
| frontend | `npm run dev` | servidor de desarrollo de Vite |
| frontend | `npm run build` | compila a `dist/` |
| frontend | `npm run lint` | ESLint |

## Variables de entorno

Ver [`backend/.env.example`](backend/.env.example) y [`frontend/.env.example`](frontend/.env.example).
En producción, el backend **no arranca** si falta una variable obligatoria y avisa cuál es.

## API

| Método | Ruta | Descripción |
|---|---|---|
| `POST` | `/api/contact` | Recibe `{ name, email, message }`. Responde `201 { ok: true }` o `400 { ok: false, error, fields }`. Límite: 5 envíos aceptados cada 15 min por IP. |
| `GET` | `/health` | Liveness: el proceso responde. Health Check Path de Render. |
| `GET` | `/ready` | Readiness: ping real a MongoDB (`503` si la base no responde). |

## Despliegue y documentación

- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md): Cloudflare, Render, Resend y procedimiento de deploy.
- [docs/DISENO.md](docs/DISENO.md): identidad visual, modos y tokens de color.
- [docs/AUDIT.md](docs/AUDIT.md): auditoría técnica.
- [docs/ROADMAP.md](docs/ROADMAP.md): estado y mejoras pendientes.
- [CHANGELOG.md](CHANGELOG.md): registro de cambios.

## Autoría

Desarrollo original: Gastón Jeremías Reynoso. Mantenimiento y reactivación: Kairós.
