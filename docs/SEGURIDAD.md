# Seguridad y límites — Accesorios Tuning (demo)

> Revisión de seguridad de la demo local **Accesorios Tuning** (versión 1.0.0,
> 2026-12-19). Este documento describe **lo revisado, lo corregido, lo que queda
> pendiente y lo que no se probó**. No es una certificación ni implica que el
> sitio sea «100 % seguro»: es una superficie de solo lectura con alcance acotado.

## 1. Alcance y modo de revisión

- **Modo:** revisión de código fuente + pruebas locales contra
  `http://127.0.0.1:4173` (servidor `server.py` con Python 3.12.10 / SQLite 3.49.1)
  en Chromium 1255 (Playwright 1.66).
- **Incluido:** `index.html`, `server.py`, `scripts/build_db.py`,
  `assets/js/*`, `assets/css/styles.css`, `data/seed.json`,
  `data/catalog.json`, `data/catalogo.db`, documentación y configuración.
- **Excluido:** despliegue público real, HTTPS/TLS real, DNS, CDN, WAF, correo,
  pentest externo y pruebas de denegación de servicio. El equipo es de escritorio
  (Windows 11) y no hay entorno de staging.
- **No aplica** (no existen en la demo): autenticación, sesiones, contraseñas,
  pagos, carrito, formularios, subida de archivos, cuentas, datos personales,
  bases de datos de usuarios, API de escritura, websockets, SSR, secretos.

## 2. Mapa de activos y superficies

| Superficie | Exposición | Datos / operación |
| --- | --- | --- |
| `/`, `/index.html`, `/assets/*` | Pública | Archivos estáticos versionados en el repo |
| `/robots.txt` | Pública | `Disallow: /` |
| `GET /data/catalog.json` | Pública | Catálogo demo en JSON (sin datos personales) |
| `GET /api/health` | Pública | Estado, demostración, versión |
| `GET /api/catalogo`, `/api/productos/:slug`, `/api/categorias/:slug` | Pública | Lectura del catálogo demo |
| `data/seed.json`, `data/catalogo.db`, `server.py`, `scripts/*`, `docs/*`, `.stitch/*`, `README.md` | **No servida** | 404 |
| `localStorage['accesorios-tuning-theme']` | Solo navegador | Preferencia `light`/`dark` |

No hay estado en el servidor salvo la caché en memoria del catálogo. No se
escribe en disco desde `server.py`. No hay cookies, analítica ni píxeles de
terceros.

Fronteras de confianza:

1. **Navegador ↔ servidor local:** HTTP en loopback; en producción debe ser HTTPS.
2. **Servidor ↔ disco:** solo lectura de `index.html`, `/assets`, `/data/catalog.json`
   y `data/catalogo.db`.
3. **Contenido del catálogo ↔ DOM:** los textos y URLs se tratan como datos y se
   insertan con DOM API/`textContent`; URLs externas validadas a `http(s)`.
4. **Sitio ↔ terceros:** solo hay enlaces externos que el usuario decide abrir;
   no se cargan recursos de terceros en tiempo de ejecución.

## 3. Controles verificados

| # | Control | Estado | Evidencia |
| --- | --- | --- | --- |
| 1 | CSP estricta sin `unsafe-inline` ni `unsafe-eval` | **Verificado** | Cabecera `Content-Security-Policy` presente en 200, 204, 400, 404, 405 y 501 (sonda HTTP cruda y Playwright). Sin violaciones de consola en 143 registros de rutas y en los 144 checks de flujos |
| 2 | Cabeceras de aislamiento y endurecimiento | **Verificado** (local) | `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` con capacidades vacías, `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Resource-Policy: same-origin` |
| 3 | Protección XSS en DOM | **Verificado** | Sin `innerHTML`/`outerHTML`/`insertAdjacentHTML`/`document.write`/`eval`/`new Function`/`srcdoc`/`javascript:` en código servido. Búsqueda con `<img src=x onerror="window.__xss=1">` se muestra como texto y no ejecuta (`window.__xss === undefined`) |
| 4 | Validación de URLs y colores no confiables | **Verificado** | `safeExternalUrl()` solo acepta `http:`/`https:`; `safeColor()` acepta solo `#hex`; enlaces externos con `target="_blank"` llevan `rel="noopener noreferrer"` |
| 5 | Inyección SQL | **Verificado** | SQLite abierto con `file:...?mode=ro`; sin SQL construido con entradas de usuario; slugs de API validados con `^[a-z0-9-]{1,80}$` y búsqueda en memoria; sin endpoints de escritura |
| 6 | Path traversal y exposición de archivos internos | **Verificado** | Lista blanca de rutas y extensión para `/assets/` + `Path.is_relative_to(ASSETS_DIR)`; rechazo de `..`, `%2e%2e`, `\` y `%00` con 400; `seed.json`, `catalogo.db`, `server.py`, `scripts/`, `docs/`, `.stitch/`, `README.md` devuelven 404 |
| 7 | Métodos HTTP | **Verificado** | Solo `GET`, `HEAD`, `OPTIONS`; `POST/PUT/PATCH/DELETE` → 405 con `Allow`; `TRACE`/verbos desconocidos → 501 JSON con `Allow` y cabeceras; `OPTIONS` → 204; `HEAD` sin cuerpo |
| 8 | Manejo de errores sin fuga de información | **Verificado** | Errores JSON genéricos (`{"error": "...", "status": N}`), sin trazas ni rutas absolutas; 500 genérico; cabecera `Server` personalizada sin versión de Python (`sys_version = ""`) |
| 9 | Exposición de red | **Verificado** | `server.py` escucha por defecto en `127.0.0.1:4173` (no `0.0.0.0`); `robots.txt` con `Disallow: /` |
| 10 | Secretos y cadena de suministro | **Verificado** | Cero dependencias npm/pip (solo biblioteca estándar); sin CDNs; fuentes e imágenes locales; sin claves/tokens en el repo (escaneo de 15 archivos: solo falsos positivos de la palabra «tokens»); se retiró del proyecto el script auxiliar que leía `STITCH_API_KEY` del entorno |
| 11 | Almacenamiento en navegador y privacidad | **Verificado** | `localStorage` solo guarda `accesorios-tuning-theme` (`light`/`dark`); sin cookies, sin analítica, sin fuentes remotas ni peticiones externas durante la navegación (0 orígenes externos registrados en las pruebas) |
| 12 | HTTPS / HSTS en producción | **No verificado / pendiente** | En local se sirve HTTP en loopback. `server.py` envía `Strict-Transport-Security` solo si `BEHIND_HTTPS_PROXY=1`; no hay despliegue HTTPS real que probar |

### CSP aplicada (cabecera de `server.py`)

```text
default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self';
font-src 'self'; connect-src 'self'; object-src 'none'; frame-src 'none';
base-uri 'none'; form-action 'none'; frame-ancestors 'none'; media-src 'none';
worker-src 'none'; manifest-src 'self'
```

- El HTML servido no contiene `<script>` ni `<style>` inline, ni atributos `style`,
  `onclick`, `onerror` o `onload`. Los scripts son `assets/js/theme-init.js`
  (síncrono en `<head>`) y `assets/js/app.js` (`defer`), ambos locales.
- Los colores de las muestras de variante se aplican con CSSOM
  (`dot.style.setProperty('--sw1', safeColor(...))`), no con atributos `style` ni
  CSS en texto; se verificó en Chromium que las muestras se pintan y que no hay
  violaciones de CSP en consola.
- Las peticiones con línea de petición que no es HTTP/1.x (estilo HTTP/0.9) reciben
  solo el cuerpo JSON del error, sin cabeceras, porque el protocolo no las admite.
  No se devuelve HTML ni se refleja la entrada en un documento renderizable.

### Pruebas de abuso ejecutadas (resumen)

- Búsqueda del catálogo con carga HTML/atributos maliciosos → texto literal, sin
  nodos inyectados ni ejecución.
- Rutas 404 y slugs inválidos → estado 404/400 controlado; sin reflejo de rutas.
- Sondas HTTP crudas: `TRACE /`, `FOO /`, petición malformada, versión inválida,
  traversal codificado y doble codificado, NUL, métodos de escritura, `OPTIONS`,
  `HEAD`, rutas internas. Resultado tras las correcciones de la sección 4: todas
  las respuestas HTTP/1.1 llevan CSP y cabeceras de seguridad; las prohibidas se
  rechazan con 400/404/405/501.
- Navegación completa (37 rutas × escritorio/tablet/móvil, temas claro y oscuro):
  0 errores de consola, 0 peticiones fallidas, 0 respuestas ≥ 400 (salvo las
  rutas 404 esperadas del router, que no generan peticiones de red), 0 orígenes
  externos.

## 4. Hallazgos de la revisión y corrección

| ID | Severidad | Estado | Descripción | Corrección y verificación |
| --- | --- | --- | --- | --- |
| H-01 | Baja (endurecimiento) | **Corregido** | `BaseHTTPRequestHandler.send_error` (usado para 501 por verbo no implementado y 400 por petición malformada) respondía HTML en inglés sin CSP ni cabeceras de seguridad | Se sobrescribió `send_error` en `DemoHandler`: respuesta JSON, cabeceras de seguridad, `Allow: GET, HEAD, OPTIONS` en 501 y `Connection: close`. Verificado con `TRACE /`, `FOO /`, `BADREQUEST` y versión inválida. Los errores de sintaxis incluyen el fragmento inválido en el mensaje, pero se sirven como `application/json` con `nosniff` (nunca como HTML) |
| H-02 | Informativo (endurecimiento) | **Corregido** | La CSP incluía `img-src 'self' data:` sin usarse y no declaraba `frame-src` | CSP ajustada a `img-src 'self'` y se añadió `frame-src 'none'`. Verificado de nuevo con los 144 checks de flujos y la auditoría de 37 rutas (0 fallos) |

No se encontraron vulnerabilidades explotables de severidad media/alta dentro del
alcance revisado. Esto describe el resultado de las pruebas hechas, no una
garantía universal.

## 5. Riesgos residuales y limitaciones

- **HTTP local sin TLS.** `python server.py` es para desarrollo/demostración en
  loopback; no debe exponerse directamente a internet sin un proxy TLS.
- **Cabeceras solo en `server.py`.** Si se publica solo con hosting estático
  (usando `data/catalog.json`), la CSP y las cabeceras de seguridad **no** viajan
  con los archivos: deben configurarse en el hosting (por ejemplo `_headers` en
  Netlify/Cloudflare Pages, `vercel.json`, configuración de nginx/Apache). El
  contenido no depende de `unsafe-inline`, así que la misma CSP es aplicable.
- **Integridad del contenido.** `seed.json` y `catalog.json` son datos de confianza
  del mantenedor. Aun si se editaran maliciosamente, el cliente muestra textos
  como texto, descarta URLs que no sean `http(s)` y valida colores; no hay
  ejecución de script desde el catálogo.
- **Sin límite de tasa.** No hay rate limiting; en una publicación real conviene
  poner el sitio tras CDN/proxy con límites (la demo no tiene operaciones costosas
  ni escritura).
- **Caché de assets de 1 hora sin hash en el nombre.** Un cambio de CSS/JS puede
  tardar hasta 1 h en verse en clientes con caché; en producción versiona los
  nombres o ajusta `Cache-Control`.
- **`Server` y `Date`.** `Date` es obligatorio en HTTP; `Server` se personaliza a
  `AccesoriosTuningDemo/1.0` y oculta la versión de Python.
- **Sin COEP.** No se añadió `Cross-Origin-Embedder-Policy: require-corp` porque
  no hace falta aislamiento de procesos cruzados; COOP/CORP, `frame-ancestors` y
  `X-Frame-Options` cubren el aislamiento y anti-clickjacking básicos.
- **Contenido de terceros.** Las URLs de fuentes y tiendas pueden cambiar; los
  derechos de las fotos de referencia deben revisarse antes de publicar (ver
  `FUENTES_Y_PRECIOS.md`).
- **No probado:** pentest externo, análisis de infraestructura/host, TLS real,
  compatibilidad con proxies/CDN, navegadores distintos de Chromium 1255.
- **Mantenimiento del patrón seguro:** cualquier función futura que use
  `innerHTML`, inserte HTML del servidor o añada scripts inline rompería las
  garantías actuales (la CSP bloquearía scripts/estilos inline, pero no un
  `innerHTML` con datos). Como endurecimiento futuro puede evaluarse
  `require-trusted-types-for 'script'`.

## 6. Checklist antes de publicar en producción

- [ ] Publicar detrás de **HTTPS** (proxy inverso o hosting) con redirección
      301 de HTTP a HTTPS y HSTS activo (`Strict-Transport-Security`).
- [ ] Replicar la CSP y las cabeceras de seguridad en el hosting si no se usa
      `server.py` delante.
- [ ] No usar `python server.py` como servidor de producción: es el servidor de
      desarrollo de la biblioteca estándar. Si se usa detrás de un proxy, fijar
      `--host 127.0.0.1` y `BEHIND_HTTPS_PROXY=1` solo en esa topología.
- [ ] Verificar en el dominio real que `/data/seed.json`, `*.db`, `docs/`,
      `.stitch/` y `scripts/` no son accesibles.
- [ ] Revisar que no se sirvan listados de directorio (`autoindex` desactivado).
- [ ] Sustituir precios, imágenes y pendientes según `FUENTES_Y_PRECIOS.md`.
- [ ] Añadir monitorización básica de disponibilidad y copias de seguridad del
      contenido (no hay datos de usuarios que respaldar).
- [ ] Repetir las pruebas de humo (rutas, consola, red) contra el dominio HTTPS.

## 7. Cobertura OWASP Top 10:2025 (referencia, no certificación)

| Categoría | Aplicabilidad en la demo | Resultado |
| --- | --- | --- |
| A01 Control de acceso | Sin cuentas ni operaciones protegidas; archivos internos bloqueados | Verificado (rutas internas 404) |
| A02 Configuración incorrecta | Cabeceras, CSP, métodos, binding local, sin listados | Verificado en local; HTTPS/HSTS pendiente en producción |
| A03 Cadena de suministro | Sin dependencias de terceros en runtime | Verificado |
| A04 Criptografía | Sin contraseñas, tokens ni criptografía propia; TLS delegado al despliegue | No aplica / pendiente TLS |
| A05 Inyección | DOM API + CSP; SQLite solo lectura sin SQL dinámico | Verificado |
| A06 Diseño inseguro | Sin flujos económicos ni estado de usuario; límites explícitos | Revisado |
| A07 Autenticación | No existe autenticación | No aplica |
| A08 Integridad | Archivos estáticos y JSON propios; sin deserialización insegura | Revisado |
| A09 Registro y alerta | Servidor local sin logs por defecto; sin datos sensibles | Limitado por alcance de demo |
| A10 Manejo de excepciones | Errores JSON genéricos; 500/503 controlados | Verificado |
