# IngArq — Fase 8: modernización visual y experiencia de usuario

Rama: `feature/ui-ux-modernization`. Aprobada por el cliente y todavía sin publicar en producción. No se
tocaron el backend, la infraestructura ni las variables de producción. No se agregaron dependencias.

## 1. Qué cambió

- **Menú móvil y header:** el menú abre y cierra de forma confiable, se puede usar con teclado y se
  adapta al teléfono en horizontal.
- **Navegación:** transiciones suaves entre páginas; al volver atrás se recupera la posición.
- **Formulario:** muestra el envío en curso, el resultado y los errores, evita envíos duplicados y
  ofrece WhatsApp si algo falla. Tiene etiquetas visibles.
- **Diseño:** paleta "Ingeniería corporativa" (azul profundo y dorado), con modo claro y oscuro y
  botón en el header. Animaciones discretas que respetan "reducir movimiento".
- **Inicio:** la foto de la portada (rascacielos de Unsplash, ajenos al estudio) se reemplazó por un
  dibujo propio de plano técnico; sus letras y medidas son decorativas. Los cuatro servicios van en
  2 × 2 (una columna en teléfonos).
- **Accesibilidad y SEO:** título principal, descripción y URL canónica en cada página; página 404
  propia.
- **Rendimiento:** logo del header de 1,4 MB a 14 KB (el original se conserva).

## 2. Diagnóstico del menú hamburguesa

Había dos causas:

1. `overflow-x: hidden` en `html` y `body` anulaba el header fijo (`position: sticky`).
2. El header se ocultaba con `transform`, lo que cambia la referencia de los elementos fijos que
   contiene: el panel del menú se ubicaba respecto del header y no de la pantalla.

Se quitó el `overflow-x` y el header ahora se oculta moviendo `top`. Además se agregó cierre con
Escape, al tocar el fondo y al cambiar de página, y bloqueo del desplazamiento con el menú abierto.

## 3. Antes y después (escritorio)

| Antes | Después (claro) |
|---|---|
| ![Inicio original](antes-inicio.jpg) | ![Inicio en modo claro](despues-inicio-claro.jpg) |
| ![Servicios original](antes-servicios.jpg) | ![Servicios en modo claro](despues-servicios-claro.jpg) |

Modo oscuro:

![Servicios en modo oscuro](despues-servicios-oscuro.jpg)

## 4. Colores y modos

- Se presentaron tres propuestas (corporativa, arquitectura, industrial) y se eligió la **A,
  corporativa**. El diseño anterior queda como respaldo: `data-palette="actual"` en
  `frontend/index.html`.
- En la primera visita se usa la preferencia del dispositivo; la elección del visitante se recuerda.
- Los textos y botones de la paleta A cumplen contraste WCAG AA en ambos modos.
- El diseño anterior en oscuro conserva problemas de contraste que ya tenía (por ejemplo, texto
  blanco sobre dorado, 2,4:1).
- Los colores están en `frontend/src/styles/palettes.css` y `variables.css`.

## 5. Pruebas

Realizadas en el navegador integrado (motor Chromium), con ventanas emuladas.

| Prueba | Resultado |
|---|---|
| 5 rutas (incluida 404), ambos modos, a 320, 375, 390, 430, 768, 1024, 1440 y 1920 px | Sin desplazamiento horizontal ni texto pegado al borde |
| Menú: 20 ciclos de abrir y cerrar (botón, Escape, fondo) y cierre al navegar | Correcto |
| Menú en horizontal (812 × 375) y cierre al pasar a escritorio | Correcto |
| Atrás y adelante, posición de desplazamiento, foco al cambiar de página | Correcto |
| Recarga directa de `/sobre` y `/contacto` (build local) | Correcto |
| Formulario: campos vacíos, éxito, error del servidor, error por campo, sin conexión, tiempo agotado, respuesta no válida, respuesta lenta y doble clic | Correcto, un solo envío |
| Reducir movimiento (simulado en JavaScript) | No se ocultan elementos para animarlos |
| `npm run lint`, build de producción y `npm audit` | Sin errores; 0 vulnerabilidades |

En esa tabla el formulario se probó con **respuestas simuladas**. Antes de publicar se probó además
contra el backend y un MongoDB locales (envío válido, honeypot, límite de envíos, validación y
servidor caído), sin enviar correos ni tocar datos de producción.

**No probado:** Safari (iPhone), Chrome en Android, Firefox, lector de pantalla, desplazamiento
táctil ni la preferencia "reducir movimiento" del sistema en las reglas CSS. Tampoco se midió Lighthouse ni Core Web Vitals.

## 6. Rendimiento (build de producción)

| Archivo | Antes | Después |
|---|---|---|
| Logo | 1.417 KB | 14 KB |
| JavaScript (gzip) | 81,0 KB | 83,4 KB |
| CSS (gzip, incluye el dibujo de teléfono) | 3,5 KB | 7,2 KB |
| HTML (gzip) | 0,7 KB | 1,0 KB |

La portada ya no descarga la foto externa: usa dos dibujos SVG propios de unos 10 KB y 3 KB. No se
cuenta el ícono de la pestaña, que no cambió.

## 7. Cómo verlo en local

```powershell
npm --prefix frontend run dev -- --host
```

La dirección "Network" que muestra permite abrirlo desde un teléfono en la misma red. El formulario
necesita un backend local; **no usar credenciales de producción**.

## 8. Riesgos y pendientes

**Antes de publicar**

- Subir la rama genera una vista previa en Cloudflare Pages. La API no permite ese origen, así que
  allí el formulario no envía; sirve para probar el resto en teléfonos.
- Probar en teléfonos reales.

**A confirmar con el cliente**

- Cuál es el logo oficial (`icon.png`, en uso, o `ingarq renovado.png`). El actual se lee poco sobre
  el azul del header.
- Si más adelante hay fotos de obras propias, pueden reemplazar el plano técnico de la portada.

**Mejoras posibles**

- El ícono de la pestaña (`favicon3.svg`) pesa unos 290 KB.
- El header mide 106 px en teléfonos; se puede reducir.

## 9. Archivos principales

- Header y menú: `components/layout/Navbar.jsx`, `styles/Navbar.css`, `components/layout/ModeToggle.jsx`.
- Navegación y animaciones: `layouts/MainLayout.jsx`, `components/layout/ScrollManager.jsx`,
  `hooks/useReveal.js`, `styles/PageTransition.css`, `styles/Motion.css`.
- Colores: `styles/variables.css`, `styles/palettes.css`, `index.html`.
- Páginas: `pages/Home`, `Servicios`, `Sobre`, `Contacto`, `NotFound`.
- SEO: `config/pageMeta.js`, `hooks/usePageMeta.js`.

(Rutas relativas a `frontend/src`, salvo `index.html`, que está en `frontend`.) El detalle de cambios
está en `CHANGELOG.md`.
