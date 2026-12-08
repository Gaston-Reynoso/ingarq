# IngArq — Frontend

SPA en React 19 + Vite 7, publicada en Cloudflare Pages. La documentación general está en el
[README principal](../README.md) y el despliegue en [docs/DEPLOYMENT.md](../docs/DEPLOYMENT.md).

```
src/
├── components/   common (WhatsApp), layout (Navbar, Footer), ui (Button, Card, Section, ServiceCard…)
├── layouts/      MainLayout (navbar + contenido + footer)
├── pages/        Home, Servicios, Sobre, Contacto, NotFound (Proyectos está desactivada)
├── routes/       AppRoutes
└── styles/       variables, estilos globales, Navbar y Footer
public/_headers   cabeceras HTTP que aplica Cloudflare Pages
```

La URL del backend se toma de `VITE_BACKEND_URL` **al compilar** (ver `.env.example`).
