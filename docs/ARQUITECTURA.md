# Arquitectura — Accesorios Tuning (demo)

## 1. Resumen

Sitio de una sola página (SPA ligera) con **hash router**, HTML semántico, CSS con
custom properties y JavaScript nativo sin frameworks ni build step. Un servidor
local en Python estándar sirve los archivos y una API JSON de solo lectura
respaldada por SQLite. Si la API no responde, el cliente usa
`data/catalog.json` como respaldo.

```text
Navegador
  ├─ index.html  ──►  theme-init.js (tema antes del primer pintado)
  │                   app.js (router + vistas + estado de UI)
  │                   styles.css (tokens claro/oscuro + componentes)
  │
  ├─ fetch /api/catalogo ──► server.py ──► data/catalogo.db (SQLite, mode=ro)
  │                               │
  │                               └─ falla o no hay Python
  ├─ fetch /data/catalog.json ◄───┘  (respaldo estático equivalente)
  │
  └─ assets/ (css, js, fonts, img) servidos con lista blanca de rutas
```

No hay backend de escritura, sesiones, cookies, base de usuarios ni servicios
externos. Toda la interacción ocurre en el navegador.

## 2. Navegación por capas

El router (`assets/js/app.js`) interpreta `location.hash` y elige una vista
independiente; cada vista se renderiza desde cero en `#app` con su propio título,
migas de pan, enlace «Volver», estado activo y foco en el `h1`.

| Capa | Ruta | Vista | Padre lógico («Volver») |
| --- | --- | --- | --- |
| 1 | `#/` | Inicio | — |
| 2 | `#/catalogo` | Catálogo completo | Inicio |
| 3 | `#/catalogo/:categoria` | Categoría | Catálogo completo |
| 3 | `#/catalogo/:categoria/:subcategoria` | Subcategoría | Categoría |
| 4 | `#/producto/:slug` | Detalle de producto | Categoría del producto |
| 2 | `#/precios-bajos` | Precios bajos | Inicio |
| 2 | `#/demo` | La demo (abre Precios y fuentes) | Inicio |
| 2 | `#/demo/precios` | Precios y fuentes | Inicio (pestañas dentro de La demo) |
| 2 | `#/demo/imagenes` | Imágenes y créditos | Inicio |
| 2 | `#/demo/pendientes` | Pendientes | Inicio |
| 2 | `#/demo/como-funciona` | Cómo funciona | Inicio |
| — | cualquier otra | 404 | Inicio |

Detalles de implementación:

- `routeFromHash()` normaliza la ruta, valida slugs y decide la vista. Cualquier
  segmento extra o slug inexistente cae en el 404 (no se muestran vistas a medias).
- `#/demo` y `#/demo/precios` comparten panel; las pestañas de La demo son enlaces
  reales (`#/demo/precios`, `#/demo/imagenes`, …) con `aria-current="page"`.
- En cada navegación se actualiza `document.title` con el formato
  `«Título · Accesorios Tuning (demo)»`, se hace scroll al inicio y, salvo en la
  carga inicial, se asigna `tabindex="-1"` al `h1` y se enfoca para que lectores de
  pantalla anuncien la nueva vista. La carga inicial no roba foco.
- `hashchange` cierra el menú móvil y el diálogo antes de renderizar. Atrás/Adelante
  del navegador funcionan de forma nativa.
- El skip link es un `<button data-skip-link>` que enfoca `#contenido` sin alterar
  el hash (un `<a href="#contenido">` chocaría con el router).

### Rutas totales verificadas (37)

- 1 Inicio, 1 catálogo, 4 categorías, 8 subcategorías, 10 fichas de producto,
  1 precios bajos, 5 rutas de La demo (`#/demo` + 4 paneles) y 7 variantes de 404.

## 3. Datos

### 3.1 Fuente de verdad: `data/seed.json`

Contiene `meta`, `categories` (4), `subcategories` (8), `products` (10),
`imageCredits` (11), `pending` (7) y `layers` (4). Los precios se guardan en
**centavos de USD** (`price`) para evitar errores de coma flotante; la app los
formatea como `$X.XX`.

Campos relevantes por producto: `slug`, `category`, `subcategory`, `hook`, `short`,
`description`, `price`, `priceNote`, `badge`, `featured`, `lowPrice`,
`confidence` (`identificado` | `tentativo`), `tentativeReason`, `image`,
`imageAlt`, `imageCredit`, `gallery`, `variants`, `includes`, `specs`, `notes` y
`sources` (etiqueta, benchmark y URL opcional).

### 3.2 Generación: `scripts/build_db.py`

`python scripts/build_db.py`:

1. Lee `data/seed.json`.
2. Crea `data/catalogo.db` desde cero en un archivo temporal y lo reemplaza con
   `os.replace` (no deja la base a medio escribir).
3. Modelo relacional normalizado: `meta`, `categories`, `subcategories`,
   `products`, `product_variants`, `product_includes`, `product_specs`,
   `product_notes`, `product_gallery`, `price_sources`, `image_credits`,
   `pending_items`, `layers`, con claves foráneas `ON DELETE CASCADE`.
4. Exporta `data/catalog.json` (mismo contenido agregado en camelCase) como
   respaldo estático y lo usan tanto la app como el servidor.

La lectura se hace con `read_catalog()` usando una URI `file:...?mode=ro`
(solo lectura) y `sqlite3.Row`; las consultas usan parámetros cuando aplica.

### 3.3 Carga en el cliente

```js
fetch('/api/catalogo')          // 1.º API local (SQLite)
  .catch(() => fetch('/data/catalog.json'))  // 2.º respaldo estático
  .then(validateCatalog)
```

- `validateCatalog` exige `meta`, `products[]` y `categories[]`; tolera ausencia
  de `subcategories`, `imageCredits`, `pending` y `layers` (las normaliza a `[]`).
- Si ambos orígenes fallan se muestra el panel «No se pudo cargar el catálogo
  demo» con explicación (`python server.py`) y botón «Reintentar» que recarga.
- Tras cargar, `indexCatalog()` crea índices en memoria por slug (`productBySlug`,
  `categoryBySlug`, `categoryById`, `subcategoryById`, `subByCatSlug`).
- La búsqueda y el orden son en memoria sobre la categoría activa: no hay
  peticiones adicionales por filtro.

## 4. Servidor local (`server.py`)

- `ThreadingHTTPServer` de la biblioteca estándar, escucha por defecto en
  `127.0.0.1:4173` (configurable con `--host`, `--port`, `--verbose` o `PORT`).
- **Estáticos:** solo `index.html` (`/`, `/index.html`), `robots.txt`,
  `/data/catalog.json` y rutas bajo `/assets/` que cumplan una expresión regular
  de lista blanca (carpetas seguras + extensiones `css|js|svg|jpg|jpeg|png|webp|woff2`).
  Se comprueba además que el destino resuelto quede dentro de `assets/`.
- **Todo lo demás es 404**, incluido `seed.json`, `catalogo.db`, `server.py`,
  `scripts/`, `docs/` y `.stitch/`. No se revela si un archivo interno existe.
- **Trayectorias:** se decodifica la URL y se rechazan `\0`, `\` y segmentos `..`
  con 400. Las rutas de API desconocidas devuelven 404 JSON.
- **Métodos:** `GET`, `HEAD` y `OPTIONS`; `POST`, `PUT`, `PATCH` y `DELETE`
  devuelven 405 con `Allow`. `OPTIONS` responde 204 sin cuerpo.
- **Caché:** el catálogo se cachea en memoria por `st_mtime_ns` de la base, con un
  lock; al regenerar la base se invalida solo. `index.html` y `catalog.json` se
  sirven con `no-store`/`no-cache`; `assets/` con `max-age=3600`.
- **Errores:** los fallos internos de la API devuelven 500 JSON genérico y se
  registran en `stderr`; si falta la base, la API responde 503 con la indicación de
  ejecutar `build_db.py`.
- El servidor no registra peticiones salvo con `--verbose`.

## 5. Frontend

### 5.1 Construcción segura del DOM

`app.js` define helpers (`el`, `svgUse`, `icon`, `clear`, `text`) que crean nodos
con `document.createElementNS`/`createElement`, asignan atributos desde una lista
controlada y escriben texto con `textContent`. No se concatenan cadenas HTML ni se
usa `innerHTML` con datos (la única mención de `innerHTML` en el código es texto
informativo dentro del panel «Cómo funciona»).

- `safeExternalUrl()` solo acepta `http:`/`https:`; el resto se descarta.
- `safeColor()` valida colores hexadecimales antes de usarlos como custom
  properties CSS (`dot.style.setProperty('--sw1', ...)`), necesarias para el
  degradado de las muestras de variante.
- Los colores de acento de categoría se aplican con atributos de datos que CSS
  mapea a tokens; no se inyectan estilos arbitrarios.
- Los textos del catálogo y de la búsqueda se insertan como texto, por lo que un
  intento de XSS en el buscador se muestra literal y no se ejecuta.

### 5.2 Estado de UI

Estado local del módulo `app.js` (sin librería): catálogo indexado, categoría y
subcategoría activas, término de búsqueda y orden por categoría, imagen/variante
activa de la ficha, tema y estado del menú/diálogo. El estado efímero (búsqueda,
orden) se conserva por categoría mientras dure la sesión de la pestaña; no se
persiste en `localStorage` salvo el tema.

### 5.3 Tema

- `assets/js/theme-init.js` se carga síncrono en `<head>`: lee
  `localStorage['accesorios-tuning-theme']` y, si no existe, `prefers-color-scheme`;
  fija `data-theme` en `<html>` antes del primer pintado para evitar destello.
- `app.js` alterna el tema, guarda la preferencia, actualiza `aria-label` del botón
  y `<meta name="theme-color">`, y escucha cambios del sistema solo cuando no hay
  preferencia guardada.
- Los tokens viven en `:root` (claro) y `[data-theme="dark"]` (oscuro); el hero es
  oscuro en ambos temas.

### 5.4 Interacción

- **Catálogo:** `<input type="search">` con botón de limpiar, `<select>` de orden,
  chips de categoría/subcategoría con `aria-current`, sidebar sticky en escritorio
  y chips desplazables en móvil. `normalizeText()` usa `NFD` + eliminación de
  diacríticos para buscar sin acentos. Los contadores y resultados se anuncian con
  `aria-live="polite"`.
- **Ficha:** galería con botones de miniatura (`aria-pressed`), radio nativo para
  variante (fieldset/legend), enlace de fuente externa, tarjetas de «incluye»,
  tabla de especificaciones, notas tipificadas, aviso ámbar si `confidence` es
  `tentativo` y fila de relacionadas.
- **Diálogo:** `<dialog id="demo-dialog">` con `showModal()` (foco atrapado nativo y
  cierre con `Escape`), rellena producto, variante y precio demo; el botón
  «Cómo funciona» navega a `#/demo/como-funciona` y cierra el diálogo.
- **Menú móvil:** botón con `aria-expanded`/`aria-controls`, cierre con `Escape`
  (devolviendo foco al botón), clic fuera o al elegir enlace.

### 5.5 CSS

`assets/css/styles.css` (~3 570 líneas, ~62 KB) sin frameworks:

- Tokens de color, espaciado, radios, sombras, tipografía y transiciones.
- `@font-face` con `font-display: swap` para Manrope y Space Grotesk locales.
- Layout con Grid/Flex, `clamp()` para escalas fluidas, container de 1280 px.
- Breakpoints orientativos: 380, 400, 560, 600, 640, 780, 800, 820, 860, 880,
  900, 960, 1000, 1020, 1040 y 1060 px.
- Foco visible global (`:focus-visible`), sin anillo en `h1` con foco programático.
- `@media (prefers-reduced-motion: reduce)` desactiva animaciones, transiciones y
  scroll suave.

## 6. Decisiones y compromisos

| Decisión | Motivo |
| --- | --- |
| Sin frameworks ni npm | Equipo con 4 GB de RAM; se prioriza ligereza, cero build y cero dependencias que auditar. |
| Hash router | Funciona en hosting estático sin reescrituras del servidor y permite rutas por capas compartibles. |
| SQLite de solo lectura + JSON de respaldo | Prueba una base real y consultable sin renunciar a poder publicar como sitio estático. |
| Precios en centavos | Evita errores de redondeo al sumar/ordenar y simplifica el formato. |
| CSP en cabeceras del servidor, no en `<meta>` | Es la forma recomendada y permite `frame-ancestors`; el HTML queda sin estilos/scripts inline. |
| Imágenes locales de referencia | La demo no depende de terceros en tiempo de ejecución y los créditos quedan explícitos; antes de publicar deben sustituirse por fotos propias. |
| Datos tentativos marcados | No se inventan especificaciones, compatibilidades ni precios: lo no confirmado se etiqueta «Por confirmar». |

## 7. Limitaciones conocidas

- El servidor local habla HTTP; en producción debe ir detrás de HTTPS/HSTS.
- Sin hosting estático, `/api/...` no existe; la app cae a `catalog.json`, pero
  las cabeceras de seguridad deben replicarse en el hosting.
- Si se sirve el sitio estático sin `#` (por ejemplo `/catalogo`), el router no
  tiene reescritura de servidor: las rutas son siempre con `#`.
- La caché de assets es de 1 hora sin hash en el nombre; tras cambios de CSS/JS
  puede requerirse recarga forzada en producción (ajustar `Cache-Control` o añadir
  versiones en los nombres si se publica).
- No hay internacionalización ni multi-moneda: todo está en español y USD.
- La búsqueda es en memoria y sobre un catálogo de 10 productos; para volúmenes
  grandes convendría índice/consulta en el servidor.
- Las fuentes de precios son referencias públicas de terceros (Facebook, tiendas,
  Instagram/TikTok) que pueden cambiar o desaparecer; ver `FUENTES_Y_PRECIOS.md`.
