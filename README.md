# Accesorios Tuning — Demo de catálogo y precios (El Salvador)

Demo web profesional, ligera y **sin frameworks ni dependencias npm**, pensada para
mostrar un catálogo de accesorios de moto y auto con navegación por capas, precios
demo en USD, fuentes de referencia, créditos de imagen y pendientes explícitos.

- **Sitio publicado (GitHub Pages):** https://gersongomez123gtf-bot.github.io/accesorios-tuning/
- **Código fuente:** https://github.com/gersongomez123gtf-bot/accesorios-tuning
  (la rama `gh-pages` contiene el sitio estático que sirve Pages; en Pages la app
  usa el respaldo `data/catalog.json` porque no hay backend Python).

> **Es una demo, no una tienda.** No hay ventas, carrito, pagos, envíos, WhatsApp,
> formularios, stock real ni datos de contacto. Los precios son de referencia y las
> piezas tentativas están marcadas como «Por confirmar».

- **Diseño:** basado en la pantalla aprobada «Inicio — Accesorios Tuning» generada
  en Stitch (proyecto `6154957363749495900`, pantalla
  `12ec51023d934c148a0b1ab87b2f56be`). Ver `.stitch/DESIGN.md`.
- **Sistema de diseño implementado:** taller limpio / automotriz premium; Space
  Grotesk + Manrope locales, azul `#0B63F6`, morado `#7B3FF2`, rojo `#E5484D`,
  tema claro y oscuro reales.
- **Imágenes:** 11 archivos locales. Las fotos de producto de terceros se
  normalizaron a 1408×880 sobre un fondo claro radial uniforme y se retocaron
  para retirar marcas de agua, logotipos y textos ajenos al producto (ver
  `docs/FUENTES_Y_PRECIOS.md`, sección 5).

## Cómo ejecutarlo

Requisitos: **Python 3.10+** (probado con Python 3.12.10 y SQLite 3.49.1). No hace
falta Node, npm ni conexión a internet.

```powershell
cd C:\Users\gerso\Desktop\proyectos\Desarrollo_Web\accesorios-tuning

# 1) (Opcional) Regenerar la base SQLite y el catálogo JSON desde data/seed.json
python scripts/build_db.py

# 2) Arrancar el servidor local en http://127.0.0.1:4173
python server.py

# Opciones: --port 8080 --host 127.0.0.1 --verbose
```

Abre `http://127.0.0.1:4173/` en el navegador. El servidor sirve el sitio estático
y la API JSON de solo lectura (`/api/...`) respaldada por `data/catalogo.db`.

### Sin Python (solo respaldo estático)

Como `data/catalog.json` contiene el mismo catálogo, la app funciona servida por
cualquier hosting estático (por ejemplo GitHub Pages o un servidor de archivos
local): si `/api/catalogo` falla, el cliente carga `data/catalog.json`. En ese caso
no existen las rutas `/api/...` y las cabeceras de seguridad del servidor local no
aplican; deben configurarse en el hosting.

## Rutas (hash router)

| Capa | Ruta | Vista |
| --- | --- | --- |
| 1 | `#/` | Inicio: hero, 4 accesos a categorías, 3 destacados y banda de aviso demo |
| 2 | `#/catalogo` | Catálogo completo: búsqueda sin acentos, orden, chips y sidebar |
| 3 | `#/catalogo/:categoria` | Portada de categoría con subcategorías y piezas |
| 3 | `#/catalogo/:categoria/:subcategoria` | Subcategoría filtrada |
| 4 | `#/producto/:slug` | Ficha: galería, variantes, precio demo, incluye, ficha técnica, notas, fuentes y relacionadas |
| 2 | `#/precios-bajos` | 7 piezas de precio bajo ordenadas de menor a mayor (sin descuentos ni escasez) |
| 2 | `#/demo` | La demo: resumen y accesos a los paneles |
| 2 | `#/demo/precios` | 10 piezas con precio demo y 14 fuentes/referencias |
| 2 | `#/demo/imagenes` | 11 créditos de imagen (4 referencias IA de Stitch + 7 fotos de terceros) |
| 2 | `#/demo/pendientes` | 7 pendientes explícitos fuera del catálogo |
| 2 | `#/demo/como-funciona` | Capas de navegación y comandos de ejecución |
| — | cualquier otra | 404 «No encontramos esta página» |

Cada vista se renderiza de forma independiente con migas de pan, enlace «Volver»
a la capa padre, estado activo (`aria-current="page"`), `document.title` propio y
foco en el `h1` al navegar.

## Funcionalidades

- **Tema claro / oscuro real** con botón, persistencia en
  `localStorage['accesorios-tuning-theme']` y seguimiento de
  `prefers-color-scheme` cuando no hay preferencia guardada (sin destello inicial
  gracias a `assets/js/theme-init.js`).
- **Catálogo por capas**: búsqueda sin distinción de acentos/mayúsculas, orden por
  destacados / precio ascendente / precio descendente / nombre, chips de categoría
  y subcategoría con contadores, estado vacío contextual y botón de limpiar.
- **Ficha de producto**: galería con miniaturas accesibles (`aria-pressed`),
  crédito de imagen visible, variantes de acabado con radio nativo y muestras de
  color, aviso ámbar para identificación tentativa, fuentes externas con
  `rel="noopener noreferrer"` y productos relacionados.
- **Diálogo «Consultar disponibilidad (demo)»**: `<dialog>` nativo con
  `showModal()`, resume producto, variante y precio demo; cierra con `Escape`, con
  «Entendido» o pulsando el fondo; enlaza a «Cómo funciona».
- **Responsive**: móvil (320–390 px), tablet (820 px) y escritorio (1280 px), con
  menú hamburguesa accesible (cierra con `Escape`, clic fuera o al navegar).
- **Accesibilidad**: skip link, foco visible, controles principales de al menos
  44 px (botones, buscador, selector y botones de icono; chips y enlaces
  secundarios de 38–42 px, por encima del mínimo AA),
  `aria-live` para anuncios/contadores, jerarquía de encabezados, contraste
  revisado y `prefers-reduced-motion` para desactivar animaciones.
- **Sin peticiones externas**: fuentes, iconos SVG (sprite propio), imágenes y
  datos son locales. Los enlaces a fuentes de terceros solo se abren si el
  usuario hace clic.

## Estructura del proyecto

```text
accesorios-tuning/
├─ index.html                 Shell HTML: sprite SVG, header, nav, diálogo y carga de CSS/JS
├─ server.py                  Servidor local + API JSON de solo lectura (SQLite)
├─ assets/
│  ├─ css/styles.css          Tokens claro/oscuro, componentes, responsive y movimiento
│  ├─ js/theme-init.js        Aplica el tema antes del primer pintado
│  ├─ js/app.js               Router, vistas, tema, búsqueda, diálogo y galería
│  ├─ fonts/                  Manrope y Space Grotesk (woff2 locales)
│  └─ img/                    11 imágenes + favicon.svg
├─ data/
│  ├─ seed.json               Fuente de verdad editable (productos, fuentes, pendientes…)
│  ├─ catalogo.db             SQLite de solo lectura que sirve server.py
│  └─ catalog.json            Respaldo estático para hosting sin Python
├─ docs/
│  ├─ ARQUITECTURA.md         Capas, rutas, datos, API y decisiones técnicas
│  ├─ SEGURIDAD.md            Controles, evidencias y límites (no promete «100 % seguro»)
│  ├─ FUENTES_Y_PRECIOS.md    Metodología, precios demo, referencias y pendientes
│  └─ VERIFICACION.md         Qué se probó, con qué herramientas y resultados
├─ .stitch/
│  ├─ DESIGN.md               Sistema de diseño implementado
│  ├─ metadata.json           Proyecto, pantalla y tokens de Stitch
│  └─ designs/                Pantalla de Inicio de referencia (PNG + HTML)
└─ scripts/build_db.py        Constructor de data/catalogo.db y data/catalog.json
```

## API local (solo lectura)

| Método | Ruta | Respuesta |
| --- | --- | --- |
| `GET` | `/api/health` | `{status, demo, database, products, version}` |
| `GET` | `/api/catalogo` | Catálogo completo (camelCase) |
| `GET` | `/api/productos/:slug` | `{product}` o 404 |
| `GET` | `/api/categorias/:slug` | `{category, subcategories, products}` o 404 |
| `POST/PUT/PATCH/DELETE` | cualquiera | `405` con cabecera `Allow` |
| `OPTIONS` | cualquiera | `204` con `Allow` |

Otros métodos no permitidos, slugs inválidos (`400`), rutas desconocidas (`404`) y
trayectorias con `..` (`400`) se rechazan. Solo se sirven `index.html`,
`robots.txt`, `/data/catalog.json` y archivos de `/assets/` con extensión
permitida; el resto (incluido `seed.json`, `catalogo.db`, `server.py`, `docs/` y
`.stitch/`) devuelve `404`.

## Editar contenido

1. Modifica `data/seed.json` (precios en centavos, fuentes, pendientes, créditos).
2. Ejecuta `python scripts/build_db.py` para regenerar `data/catalogo.db` y
   `data/catalog.json`.
3. Recarga el navegador. El servidor cachea el catálogo por fecha de modificación
   de la base, así que toma los cambios sin reiniciar.

No edites `data/catalog.json` ni `data/catalogo.db` a mano: se regeneran.

## Seguridad y límites

Antes de publicar, revisa `docs/SEGURIDAD.md`. En resumen:

- CSP estricta sin `unsafe-inline` ni `unsafe-eval`, más `X-Content-Type-Options`,
  `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, COOP/CORP y
  `frame-ancestors 'none'`. La CSP vive en las cabeceras de `server.py`; el HTML
  no lleva scripts ni estilos inline.
- El DOM se construye con `createElement`, `textContent` y atributos controlados;
  no se usa `innerHTML` con datos.
- La base se abre en modo solo lectura (`file:...?mode=ro`) y las consultas usan
  parámetros; no hay entradas de usuario que lleguen a SQL ni endpoints de escritura.
- No hay secretos, credenciales, formularios, cookies ni autenticación.
- **HTTPS:** el servidor local habla HTTP en `127.0.0.1`. En producción debe
  publicarse detrás de HTTPS (proxy inverso o hosting) y activar HSTS; el código
  ya envía `Strict-Transport-Security` si existe `BEHIND_HTTPS_PROXY=1`.

Esta demo **no** es una tienda y **no** debe presentarse como «100 % segura»:
es una superficie de solo lectura con alcance acotado. Los pendientes de producto,
imágenes propias y canales comerciales están documentados en
`docs/FUENTES_Y_PRECIOS.md`.

## Documentación

- `docs/ARQUITECTURA.md` — cómo está construido y por qué.
- `docs/SEGURIDAD.md` — controles, evidencias y lo que queda pendiente.
- `docs/FUENTES_Y_PRECIOS.md` — de dónde salen los precios demo y qué falta confirmar.
- `docs/VERIFICACION.md` — pruebas ejecutadas y sus resultados.
- `.stitch/DESIGN.md` — tokens, componentes y reglas visuales.
