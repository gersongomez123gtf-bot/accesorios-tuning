# Verificación — Accesorios Tuning (demo)

**Fecha:** 2026-12-19 (ronda final tras el retoque de imágenes)
**Entorno:** Windows 11, Python 3.12.10 (SQLite 3.49.1), Node v26.13.1,
Chromium 1255 (Playwright 1.66, `chrome-win64/chrome.exe`), servidor
`python server.py` en `http://127.0.0.1:4173`.

**Resultado global:** **0 fallos** en la ronda final. Se ejecutaron 2397 checks
con Playwright (auditoría de rutas + flujos, 143 registros de ruta), 110
comprobaciones HTTP/API y las comprobaciones de sintaxis y generación de datos.
La revisión de seguridad se mantiene según `SEGURIDAD.md` (H-01 y H-02 siguen
aplicadas).

## 1. Resumen

| Prueba | Alcance | Resultado |
| --- | --- | --- |
| Sintaxis JS y Python | `app.js`, `theme-init.js`, `server.py`, `build_db.py` | OK |
| Generación de datos | `python scripts/build_db.py` | OK: 10 productos, 4 categorías, 8 subcategorías, 14 fuentes, 11 créditos, 7 pendientes, 4 capas |
| Auditoría de rutas | 37 rutas × 5 combinaciones de viewport/tema (143 registros) | **0 fallos** |
| Flujos interactivos | 31 checks en 4 grupos | **0 fallos** |
| Sondas HTTP/API | 110 comprobaciones (`http.client` + 1 sonda cruda por socket) | **0 fallos** |
| Imágenes | 11 archivos locales servidos 200 + 7 fotos retocadas revisadas | **0 rotas**; sin defectos visibles a tamaño real |
| Contraste de tokens | Tema claro y oscuro (medición de la ronda de diseño; CSS sin cambios en el retoque) | AA/AAA en las muestras medidas |
| Revisión visual | Capturas nuevas en escritorio, móvil y tablet, claro/oscuro | Sin defectos bloqueantes |

## 2. Sintaxis y datos

- `node --check assets/js/app.js` → OK.
- `node --check assets/js/theme-init.js` → OK.
- `python -m py_compile server.py scripts/build_db.py` → OK.
- `python scripts/build_db.py` → «OK: data/catalogo.db y data/catalog.json
  actualizados (10 productos, 4 categorías, 8 subcategorías)».
- Comprobación de `data/catalog.json` y de `data/seed.json`: productos 10,
  categorías 4, subcategorías 8, `price_sources` 14, `image_credits` 11
  (4 referencias visuales de Stitch + 7 fotos de terceros), `pending` 7,
  `layers` 4. La galería del rotor quedó vacía (`[]`) y el archivo retirado
  `rotor-lujo-real.jpg` ya no aparece en créditos ni en datos.
- Archivos de crédito existentes: los 11 declarados existen en `assets/img/`
  (`missing files: []`).
- Precios bajos ordenados: 1.25, 2.50, 4.99, 6.99, 8.99, 22.99, 24.99.
- `/api/health` responde 200 con `{status:"ok", demo:true, database:"sqlite",
  products:10, version:"1.0.0"}`.

## 3. Auditoría de rutas (Playwright)

**Rutas construidas (37):** Inicio (1), catálogo (1), 4 categorías, 8
subcategorías, 10 fichas de producto, Precios bajos (1), `#/demo` + 4 paneles
(5) y 7 variantes de 404 (`#/no-existe`, `#/catalogo/no-existe`,
`#/catalogo/iluminacion-led/no-existe`, `#/producto/no-existe`,
`#/demo/no-existe`, `#/producto/rotor/extra`,
`#/catalogo/iluminacion-led/cocuyos-t10/extra`).

| Combinación | Viewport | Tema | Rutas | Consola | Pageerror | Peticiones fallidas | Respuestas ≥ 400 | Peticiones externas |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `desktop-light` | 1280×800 | claro | 37 | 0 | 0 | 0 | 0 | 0 |
| `desktop-dark` | 1280×800 | oscuro | 37 | 0 | 0 | 0 | 0 | 0 |
| `mobile-light` | 390×844 | claro | 37 | 0 | 0 | 0 | 0 | 0 |
| `mobile-dark` | 360×780 | oscuro | 20 (subconjunto) | 0 | 0 | 0 | 0 | 0 |
| `tablet-light` | 820×1180 | claro | 12 (subconjunto) | 0 | 0 | 0 | 0 | 0 |

Total: **143 registros, 0 fallos**. Por cada ruta se comprobó (2354 checks de
ruta + 12 de imágenes servidas; con los 31 checks de flujos suman 2397):

- `h1` único y con texto; `document.title` contiene «Accesorios Tuning (demo)»;
  tema claro/oscuro aplicado según la combinación.
- Sin overflow horizontal (`scrollWidth − innerWidth ≤ 1 px`).
- Todas las imágenes cargadas (`complete && naturalWidth > 0`), con atributo
  `alt`; `alt=""` solo se acepta en las miniaturas decorativas de
  `.credit-thumb` (tarjetas de crédito con texto).
- Enlaces con `href` no vacío; `target="_blank"` solo con `https://` y
  `rel="noopener noreferrer"`; sin IDs duplicados; sin `undefined`, `NaN` ni
  `[object Object]` visibles.
- Estado activo: exactamente 1 enlace con `aria-current="page"` en
  `.primary-nav` en todas las rutas válidas y 0 en las 7 variantes de 404.
- Contadores esperados: Inicio con 4 `.cat-card` y 3 `.p-card`; Catálogo con
  10 `.p-card`; categorías con 4, 1, 2 y 3 piezas; subcategorías con 2, 2, 1,
  1, 1, 1, 1 y 1 piezas; Precios bajos con 7 `.deal-row` y sin `<del>`/`<s>`;
  La demo con 4 pestañas y contadores «10 piezas demo / 14 fuentes de precio /
  11 imágenes registradas»; panel Precios con 10 `.benchmark-card`, valores
  10/14/4/7 y pestañas 10/11/7; panel Imágenes con 11 `.credit-card`, la lista
  exacta de 11 archivos, la regla «4 recursos son referencias visuales…» y sin
  `rotor-lujo-real`; panel Pendientes con 7 `.pending-card`; Cómo funciona con
  el bloque `python server.py`.
- En las 10 fichas: 1 imagen principal cargada, **sin** tira
  `.gallery-thumbs` (galería de una sola imagen) y crédito visible
  `Imagen: …`; el rotor usa `assets/img/rotor-lujo.jpg` con crédito de Stitch.
- En 404: panel `.not-found` y título «No encontramos esta página».
- Todos los archivos de `assets/img/` (11 imágenes + `favicon.svg`) se sirvieron
  con 200; `assets/img/led-t1157.jpg` (nombre inexistente) devolvió 404.

**Capturas de esta ronda:** `%TEMP%\accesorios-verify2\` (23 archivos). Se
revisaron visualmente: Inicio escritorio claro y oscuro, Inicio móvil tras
recorrer la página, Catálogo completo en escritorio claro/oscuro y móvil, las 9
galerías de producto con imagen (`rotor`, `catch-anodizado`, `catch-compacto`,
`led-t10`, `led-t15`, `led-1157`, `regulador`, `perilla`, `link`), ficha del
Link en escritorio y móvil, ficha de la Perilla y el panel Imágenes y créditos.
Las capturas de página completa se tomaron tras recorrer la página en pasos
para disparar la carga diferida (`loading="lazy"`).

## 4. Flujos interactivos (Playwright)

**31 checks, 0 fallos**, repartidos así:

| Grupo | Checks | Qué se probó |
| --- | ---: | --- |
| Tema | 7 | Inicio en claro; botón cambia a oscuro y guarda `localStorage['accesorios-tuning-theme']`; `meta[theme-color]` pasa a `#0A0E13`; persiste tras recargar; vuelve a claro; sin errores de consola |
| Catálogo y búsqueda | 7 | «t10» → 2 resultados y contador `aria-live`; carga XSS `<img src=x onerror="window.__xss=1">` sin ejecutar, sin nodo inyectado y estado vacío; botón limpiar → 10 piezas; orden por precio ascendente deja primero $1.25; sin errores |
| Ficha del rotor y diálogo | 8 | Sin `.gallery-thumbs`; 1 imagen principal; crédito con «Stitch» y «Referencia visual»; clic en «Consultar disponibilidad (demo)» abre el `<dialog>` con el producto; `Escape` lo cierra; sin errores |
| Móvil (390 px) | 9 | Botón de menú visible; abrir actualiza `aria-expanded="true"` y muestra `#mobile-nav`; clic en «Catálogo» navega a `#/catalogo`, cierra el menú y enfoca el `h1`; 10 piezas; sin overflow; sin errores |

Además se comprobó la carga diferida real en móvil (Inicio y ficha del Link):
tras recorrer la página en pasos, todas las imágenes `loading="lazy"` quedaron
`complete` con `naturalWidth = 1408`.

## 5. Sondas HTTP/API

**110 comprobaciones, 0 fallos** contra `127.0.0.1:4173` (`http.client` y 1
petición cruda por socket):

- **Salud y catálogo:** `/api/health` (200, payload y cabeceras) y
  `/api/catalogo` (200; 10 productos, 4 categorías, 8 subcategorías, 11
  créditos, 4 de IA, sin `rotor-lujo-real`, galería del rotor vacía, imagen
  `rotor-lujo.jpg`). CSP con `default-src 'self'`, `img-src 'self'` y
  `frame-ancestors 'none'`.
- **Estáticos:** `/`, `/index.html`, `/robots.txt`, CSS, JS, fuentes,
  `data/catalog.json` y las 10 imágenes de producto → 200 con cabeceras de
  seguridad; `/assets/img/led-t1157.jpg` → 404.
- **API:** `/api/productos/rotor-de-lujo-tapa-magneto` (200) y
  `/api/categorias/rotores-de-lujo` (200, 1 pieza).
- **Errores controlados (JSON con `error` y `status`):**
  `/api/productos/no-existe` (404), `/api/categorias/no-existe` (404),
  `/api/no-existe` (404), `/api/productos/MAYUS` (400),
  `/api/productos/foo%2Fbar` (400).
- **Métodos:** `POST /api/catalogo`, `PUT /`, `DELETE /api/catalogo`,
  `PATCH /x` → 405 con `Allow: GET…` y cabeceras; `OPTIONS` en `/api/catalogo`
  y `/` → 204 con cabeceras. Petición cruda `FOO /` → 501 con cabeceras de
  seguridad y cuerpo JSON.
- **Rutas internas y traversal:** `/data/seed.json`, `/data/catalogo.db`,
  `/server.py`, `/scripts/build_db.py`, `/docs/SEGURIDAD.md`, `/README.md`,
  `/.stitch/metadata.json`, `/.stitch/designs/inicio-desktop.html`,
  `/assets/foo.txt`, `/assets/img/`, `/%252e%252e/server.py`,
  `/assets/js/../../server.py` → 404/400 con cabeceras y sin fuga de contenido;
  variantes con `..`, `%2f`, `%00` → 400/404.
- **HTML:** sin scripts inline ni claves o tokens.

## 6. Contraste y objetivos táctiles

Medición con Chromium sobre elementos renderizados (relaciones de contraste
calculadas con luminancia relativa WCAG). El CSS y los tokens no cambiaron en
la ronda de retoque de imágenes:

| Elemento | Claro | Oscuro |
| --- | ---: | ---: |
| Texto de página sobre fondo | 15.81 | 17.70 |
| Título en tarjeta blanca/superficie | 17.12 | 16.32 |
| Texto secundario en tarjeta (Inicio) | 8.37 | 9.08 |
| Precio destacado en tarjeta | 6.08 | 9.11 |
| Nota legal del pie | 5.47 | 5.85 |
| Botón primario (blanco sobre azul) | 5.09 | 4.58 |
| Enlace de navegación | 6.08–8.37 | 8.68–9.08 |
| Eyebrow sobre fondo de vista (Catálogo) | 5.62 | 9.41 |

Hero (fondo `#0B1017`–`#0C121B`): texto `#F5F8FC` 17.6–17.9, subtítulo
`#C3CEDF` 11.8–12.0, eyebrow `#A9C4F5` 10.6–10.8, texto atenuado `#8595AE`
6.2–6.3. Todos los pares medidos superan AA (4.5:1); los textos principales
superan AAA (7:1). El hero se revisó además en capturas de ambos temas.

Objetivos táctiles a 390 px: botones de icono 44×44, CTA del hero 48 px, CTA
del menú móvil 44 px, enlaces del menú móvil 50 px, buscador 44 px, selector de
orden 44 px y tarjetas de categoría 358×208. Los chips de categoría miden 38 px
de alto y algunos enlaces secundarios 38–42 px: superan el mínimo AA de
24×24 px, pero no los 44 px recomendados para todos los controles.

## 7. Revisión de seguridad

Ver `docs/SEGURIDAD.md`. Evidencias ejecutadas en esta ronda:

- Escaneo de sinks peligrosos (`innerHTML`, `outerHTML`, `insertAdjacentHTML`,
  `document.write`, `eval`, `new Function`, `srcdoc`, `javascript:`,
  `window.open`, `postMessage`, `document.cookie`): sin coincidencias en código
  servido; la única aparición de `innerHTML` es texto informativo del panel
  «Cómo funciona». Los únicos usos de `localStorage` son la preferencia de tema.
- Escaneo de secretos: sin claves, tokens ni contraseñas en el proyecto; las
  únicas menciones a `STITCH_API_KEY` están en documentación que explica que se
  retiró del proyecto.
- 110 comprobaciones HTTP descritas en la sección 5, todas con CSP y cabeceras
  en respuestas HTTP/1.1.
- XSS en buscador y CSP sin violaciones comprobados en los flujos (31 checks).
- 0 peticiones externas durante toda la auditoría de rutas.
- Correcciones de la revisión de seguridad que siguen aplicadas: `send_error`
  JSON con cabeceras para 501/400 (H-01) y CSP ajustada (`img-src 'self'`,
  `frame-src 'none'`) (H-02).

## 8. Qué no se probó

- Navegadores distintos de Chromium 1255 (Firefox, WebKit/Safari, Edge); Brave
  usa el mismo motor Chromium, pero no se ejecutó una sesión automatizada
  específica sobre Brave en esta ronda.
- Lectores de pantalla reales (NVDA, JAWS, VoiceOver): la accesibilidad se
  verificó con teclado, atributos ARIA, foco y contraste automatizados, no con
  una sesión manual de lector de pantalla.
- Lighthouse/axe u otras herramientas externas de auditoría (no se instalaron
  dependencias).
- Despliegue real con HTTPS, proxy inverso, CDN o hosting estático.
- Pruebas de carga, concurrencia o estrés.
- Compatibilidad con versiones anteriores de Python (< 3.10).

## 9. Cómo repetir

```powershell
cd C:\Users\gerso\Desktop\proyectos\Desarrollo_Web\accesorios-tuning
python scripts/build_db.py
python server.py            # deja esta terminal abierta; abre http://127.0.0.1:4173
```

Los scripts de verificación con Playwright se ejecutaron desde archivos
temporales en `%TEMP%\opencode\` (`verify-accesorios.js`, `verify-http.py`,
`diag-catalog.js`, `diag-mobile.js`; fuera del repositorio y no son necesarios
para usar la demo). No se añadieron dependencias al proyecto: se usó el
Chromium 1255 ya descargado y el paquete Playwright de la caché de npm.
