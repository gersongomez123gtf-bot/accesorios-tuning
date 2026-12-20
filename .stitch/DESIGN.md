# Sistema de diseño — Accesorios Tuning (demo)

Fuente de verdad visual: pantalla aprobada **«Inicio — Accesorios Tuning»** de Stitch
(`.stitch/designs/inicio-desktop.png` y `.stitch/designs/inicio-desktop.html`).
La implementación vive en `assets/css/styles.css`; los tokens de color, tipografía,
radios y sombras se reprodujeron con variables CSS y se extendieron al resto de vistas.

## 1. Dirección creativa

**Taller limpio / automotriz premium.** Superficies claras y ordenadas, tipografía
técnica con carácter, acentos azul, morado y rojo usados con moderación, y un hero
oscuro que actúa como pieza central. El resultado debe sentirse profesional y
confiable, no como una tienda genérica ni como una interfaz «gamer».

- **Sí:** grillas claras, bordes de 1 px, radios de 12–20 px, sombras suaves,
  etiquetas tipo píldora, precios en Space Grotesk, jerarquía tipográfica marcada.
- **No:** neón, fibra de carbono, glassmorphism, degradados arcoíris, animaciones
  llamativas, descuentos tachados, contadores de escasez ni tono publicitario agresivo.
- **Tono de voz:** cercano y directo («Tu máquina, con más actitud.»), en español
  con términos técnicos comprensibles. Siempre claro sobre lo que es demo.

## 2. Tokens

### 2.1 Color — tema claro

| Rol | Token | Valor |
| --- | --- | --- |
| Fondo de página | `--bg` | `#F4F6F9` |
| Fondo alterno | `--bg-soft` | `#EDF1F6` |
| Superficie / tarjeta | `--surface` | `#FFFFFF` |
| Superficie secundaria | `--surface-2` | `#F7F9FC` |
| Superficie terciaria | `--surface-3` | `#EDF1F7` |
| Borde | `--border` | `#DEE2ED` |
| Borde fuerte | `--border-strong` | `#C4CDDC` |
| Texto principal | `--text` | `#171C23` |
| Texto secundario | `--text-2` | `#454E5F` |
| Texto terciario | `--text-3` | `#5F6A7C` |
| Primario (botones, chips activos) | `--primary` | `#0B63F6` |
| Primario hover | `--primary-hover` | `#004DC5` |
| Primario para texto | `--primary-ink` | `#0B57E0` |
| Primario suave | `--primary-soft` | `#E6EEFF` |
| Violeta (acento) | `--violet` / `--violet-ink` | `#7B3FF2` / `#6427DB` |
| Rojo (acento) | `--red` / `--red-ink` | `#E5484D` / `#B92C33` |
| Pizarra (acento) | `--slate-ink` | `#273244` |
| Advertencia | `--amber-bg` / `--amber-border` / `--amber-ink` | `#FFF3D6` / `#EBC069` / `#7A4A00` |
| Foco | `--focus` | `#0B63F6` |

### 2.2 Color — tema oscuro

| Rol | Token | Valor |
| --- | --- | --- |
| Fondo de página | `--bg` | `#0A0E13` |
| Superficie / tarjeta | `--surface` | `#111821` |
| Superficie secundaria | `--surface-2` | `#151F2B` |
| Superficie terciaria | `--surface-3` | `#1B2735` |
| Borde | `--border` | `#253243` |
| Borde fuerte | `--border-strong` | `#3A4B62` |
| Texto principal | `--text` | `#F2F5F9` |
| Texto secundario | `--text-2` | `#AEBACB` |
| Texto terciario | `--text-3` | `#8695A9` |
| Primario | `--primary` / `--primary-hover` | `#2F6FEA` / `#1F5AD6` |
| Primario para texto | `--primary-ink` | `#8AB6FF` |
| Primario suave | `--primary-soft` | `rgba(47, 111, 234, 0.20)` |
| Violeta para texto | `--violet-ink` | `#BFA4FF` |
| Rojo para texto | `--red-ink` | `#FF989C` |
| Advertencia | `--amber-bg` / `--amber-border` / `--amber-ink` | `rgba(245,158,11,.13)` / `rgba(245,158,11,.40)` / `#FFD27A` |

### 2.3 Hero

El hero es siempre oscuro en ambos temas, como en la referencia:

- Fondo base `#0B1017` con luces radiales muy contenidas (violeta 22 % arriba a la
  derecha, azul 20 % abajo a la izquierda).
- Texto `#F5F8FC`; texto secundario `#C3CEDF`; bordes translúcidos
  `rgba(185, 196, 214, 0.22)`.
- Etiqueta flotante del producto en blanco `#FFFFFF` con texto `#171C23` para
  garantizar contraste sobre la imagen.

### 2.4 Tipografía

| Uso | Familia | Peso | Archivo local |
| --- | --- | --- | --- |
| Títulos, navegación, etiquetas, precios | **Space Grotesk** | 500–700 | `assets/fonts/space-grotesk-latin.woff2` |
| Cuerpo, descripciones, controles | **Manrope** | 400–800 | `assets/fonts/manrope-latin.woff2` |
| Rutas y bloques de código | Monoespaciada del sistema | 400–500 | — |

Escala principal (fluida con `clamp()`):

| Elemento | Tamaño | Interlineado | Tracking |
| --- | --- | --- | --- |
| Hero `h1` | `clamp(34px, 6.4vw, 52px)` | 1.04 | −0.025em |
| Título de página | `clamp(28px, 4vw, 38px)` | 1.1 | −0.022em |
| Título de producto | `clamp(28px, 3.6vw, 38px)` | 1.08 | −0.022em |
| Título de sección | `clamp(21px, 2.4vw, 25px)` | 1.2 | −0.015em |
| Título de tarjeta | 19px | 1.25 | −0.012em |
| Precio grande (ficha) | 34px | 1.15 | −0.02em |
| Precio de tarjeta | 22px | 1.15 | −0.02em |
| Cuerpo | 16px | 1.6 | 0 |
| Texto de apoyo | 13.5–14.5px | 1.55–1.65 | 0 |
| Etiqueta superior (eyebrow) | 11–11.5px | 1.5 | +0.10–0.14em, mayúsculas |

### 2.5 Espaciado, radios y elevación

- **Contenedor:** máximo `1280px`; margen lateral `clamp(16px, 3vw, 24px)`.
- **Header:** `72px` de alto, `sticky`, fondo `--surface`, borde inferior de 1 px.
- **Ritmo vertical:** 16–24px dentro de componentes; 28–42px entre secciones.
- **Radios:** 10px (controles internos), 12px (botones, inputs, miniaturas),
  14–16px (tarjetas), 18–20px (hero, galería, diálogo), píldora para chips y CTAs.
- **Sombras:** `--shadow-sm` para tarjetas en reposo, `--shadow-md` para hover y
  hero, `--shadow-lg` para el diálogo modal. Nunca sombras duras ni de color neón.

## 3. Componentes

### Navegación y estructura

- **Header:** marca con símbolo ciclón + «Accesorios TUNING» (TUNING en azul),
  navegación principal (Inicio, Catálogo, Precios bajos, La demo), botón de tema
  circular, CTA «Explorar catálogo» en píldora y menú hamburguesa por debajo de
  1020px. Enlace activo con `aria-current="page"` y subrayado azul de 2px.
- **Menú móvil:** panel desplegable bajo el header, enlaces apilados con estado
  activo en `--primary-soft`; se cierra al navegar, al pulsar fuera o con `Escape`.
- **Migas de pan:** texto de 13px separado por «/», último elemento truncado con
  elipsis y sin enlace. En todas las vistas salvo Inicio.
- **Enlace «Volver»:** con flecha que se desplaza 3px a la izquierda en hover;
  siempre apunta a la capa padre lógica.
- **Cabecera de vista:** eyebrow en mayúsculas, `h1`, texto de apoyo limitado a
  68–78 caracteres por línea y chips de estadísticas opcionales.
- **Footer:** dos filas: marca + enlaces utilitarios y nota legal de demo.

### Tarjetas

- **Categoría (`.cat-card`):** icono en cuadro suave con el color de acento de la
  categoría, flecha circular, nombre, lema y pie «DESDE» + precio mínimo. Acento
  por categoría: azul (Iluminación), violeta (Rotor), rojo (Catch Can), pizarra
  (Ajuste y Estilo). En hover se eleva 3px y el borde toma el acento.
- **Producto (`.p-card`):** imagen 16:10, flags superiores (Destacado, Precio más
  bajo, Por confirmar), píldora de categoría, título, descripción de dos líneas,
  precio + nota y CTA «Ver detalle →». Toda la tarjeta es clicable mediante el
  enlace del título; el foco visible rodea el conjunto.
- **Ficha de información (`.info-card`):** icono en contenedor suave, título y
  contenido (listas de verificación, descripción, tabla de especificaciones,
  notas con borde lateral según su tipo).
- **Fuentes (`.source-item`):** etiqueta, enlace externo seguro si existe y texto
  de referencia; las fuentes sin URL se indican como tales.
- **Benchmark (`.benchmark-card`):** nombre + estado de confianza + precio, y
  debajo la lista de fuentes que sustentan el precio demo.

### Controles y estados

- **Botones:** primario azul con texto blanco; contorno con borde fuerte; enlace
  de texto; icono circular de 44×44px. Altura mínima táctil de 38–50px.
- **Buscador:** input de 44px con icono de lupa, botón de limpiar (34px) y foco
  con anillo azul suave; búsqueda sin distinción de acentos ni mayúsculas.
- **Selector de orden:** `<select>` nativo estilizado, 44px de alto.
- **Chips de categoría/subcategoría:** píldoras con contador; estado activo en
  azul sólido con texto blanco.
- **Sidebar de catálogo:** sticky en escritorio (≥1000px), tarjeta con enlaces,
  contadores y accesos a Precios bajos y La demo; en móvil se sustituye por chips.
- **Variantes:** radios nativos visualmente ocultos + chip con muestra circular de
  color y nombre. El foco de teclado se dibuja sobre el chip. Nunca se comunica
  el acabado solo por color.
- **Galería:** imagen principal 4:3 con `object-fit: contain` para no recortar
  producto, miniaturas 4:3 de 92px con `aria-pressed`; crédito de imagen visible.
- **Avisos:** tarjeta ámbar para advertencias de identificación tentativa; banda
  informativa para recordar el alcance de demo; texto de nota al pie para fuentes.
- **Estado vacío / 404 / error de carga:** panel punteado con icono, título,
  explicación y acciones para limpiar búsqueda o volver.
- **Diálogo modal:** `<dialog>` nativo con `showModal()`, fondo oscurecido,
  título, producto, variante seleccionada, precio, explicación de demo, enlace a
  «Cómo funciona» y botón «Entendido». Cierra con `Escape`, con el botón de cerrar
  o pulsando el backdrop.

## 4. Movimiento

- Entrada de vista: `opacity 0 → 1` y `translateY(6px → 0)` en 280ms.
- Hover de tarjetas: elevación de 2–3px y sombra media en 180ms.
- Zoom de imagen de tarjeta: `scale(1.035)` en 350ms.
- Flechas de enlaces: desplazamiento de 3px en 150–180ms.
- Diálogo: `translateY(8px) scale(.985) → 1` y opacidad en 200ms.
- Spinner de carga: rotación lineal de 800ms.
- **`prefers-reduced-motion: reduce`:** desactiva animaciones y transiciones
  (duración 0.001ms), y desactiva el desplazamiento suave.

## 5. Responsive

| Rango | Comportamiento |
| --- | --- |
| < 600px | Una columna; hero apilado; CTA del header oculto; menú hamburguesa; tabs a ancho completo en pantallas muy estrechas; filas de precio reordenadas en dos líneas. |
| 600–819px | Tarjetas de categoría y producto en 2 columnas; CTA del header visible. |
| 820–959px | Secciones de producto en 2 columnas; galería y ficha aún apiladas. |
| ≥ 960px | Hero en 2 columnas (7fr/5fr); ficha de producto en 2 columnas con galería sticky; relacionadas en grid. |
| ≥ 1000–1060px | Sidebar de catálogo visible; 3 columnas de productos; categorías en 4 columnas desde 1040px. |
| ≥ 1020px | Navegación principal visible; se oculta el menú hamburguesa. |

## 6. Accesibilidad

- Contraste revisado en ambos temas; el texto azul usa `--primary-ink`, no el azul
  de botón sobre blanco.
- Enlace «Saltar al contenido principal» visible al recibir foco; intercepta el
  clic para llevar el foco a `#contenido` sin alterar la ruta hash.
- Foco visible global de 3px (`:focus-visible`) con offset de 2px; los títulos que
  reciben foco programático no muestran anillo.
- Al cambiar de ruta se enfoca el `h1` de la nueva vista (excepto en la carga
  inicial) y se actualiza `document.title`.
- `aria-current="page"` en navegación principal, móvil, sidebar, chips y pestañas.
- Imágenes con texto alternativo descriptivo; imágenes decorativas con `alt=""`.
- Contadores de resultados y región de anuncios con `aria-live="polite"`.
- Radios de variante agrupados en `<fieldset>` con `<legend>`; controles con
  etiquetas asociadas.
- Sin dependencia exclusiva del color: cada estado lleva texto o icono.

## 7. Reglas para futuras vistas

1. Reutilizar los tokens de `:root` y `[data-theme="dark"]`; no introducir colores
   literales nuevos sin justificarlo.
2. Los precios siempre en Space Grotesk y con su nota de alcance («por unidad»,
   «por par», «del kit», «tentativo»).
3. Cualquier pieza no confirmada debe mostrar el estado «Por confirmar» y su
   explicación; nunca rellenar especificaciones por suposición.
4. No añadir descuentos, cuentas regresivas, stock ni cierres de venta mientras el
   sitio sea una demo.
5. Construir el DOM con `createElement` y `textContent`; no usar `innerHTML` con
   datos ni estilos inline en el marcado (la CSP es estricta).
6. Todo componente nuevo debe probarse en 360, 390, 768, 1000 y 1280px, en tema
   claro y oscuro, y con teclado.
