# Identidad visual y tokens de diseño

Paleta aprobada: **A · Ingeniería corporativa** (azul profundo y dorado), con modo claro y oscuro.

## Cómo se aplica

```html
<html data-palette="a" data-mode="light">
```

| Atributo | Valores | Quién lo define |
|---|---|---|
| `data-palette` | `a` (en uso) o `actual` (diseño anterior, respaldo) | `frontend/index.html` |
| `data-mode` | `light` o `dark` | El visitante con el botón del header; si no eligió, su dispositivo |

La elección del visitante se guarda en `localStorage` (`ingarq-mode`). Un script en `index.html` la
aplica antes de pintar, para que no parpadee.

## Dónde están los colores

- `frontend/src/styles/variables.css`: nombres de los tokens `--color-*` y valores base (son los del
  diseño `actual` oscuro).
- `frontend/src/styles/palettes.css`: valores de cada paleta y modo.

Los componentes no usan colores literales: usan `var(--color-…)`. La excepción son los dibujos de la
portada y algunos bloques propios de la paleta A en `palettes.css`.

## Colores principales de la paleta A

| Uso | Claro | Oscuro |
|---|---|---|
| Fondo | `#e4e9f0` | `#0b1727` |
| Franja | `#d3dde8` | `#12243a` |
| Texto | `#14283f` | `#eef2f7` |
| Texto secundario | `#345b7e` | `#a9bbcf` |
| Acento y botón principal | `#b89b64` | `#b89b64` |
| Header y menú | `#14283f` | `#14283f` |

Por zona hay tokens propios para header (`--color-header-*`), footer (`--color-footer-*`), portada
(`--color-hero-*`, `--color-plano-*`) y botones (`--color-button*`).

## Portada

El fondo es un dibujo propio de plano técnico (`assets/hero-plano.svg` y, hasta 900 px de ancho,
`hero-plano-movil.svg`). Los ejes y medidas son decorativos: no representan obras reales.

## Al cambiar un color

1. Cambiarlo en `palettes.css`, en los dos modos si corresponde.
2. Verificar contraste WCAG AA: 4,5:1 en texto y 3:1 en texto grande, íconos y foco.
3. Revisar el menú móvil, las tarjetas y el formulario con sus mensajes.

## Logo

El header usa `assets/icon-192.png`, copia reducida de `icon.png`. Cuál es el logo oficial y su
legibilidad sobre el azul siguen pendientes de confirmar con el cliente.
