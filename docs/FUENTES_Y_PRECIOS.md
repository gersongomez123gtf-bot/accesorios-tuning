# Fuentes, precios demo y pendientes

> Documento de trazabilidad de la demo **Accesorios Tuning (El Salvador)**.
> Los importes son **precios demo de referencia en USD**, no ofertas comerciales.
> No hay descuentos, precios tachados, cupones ni escasez artificial.

Última actualización del catálogo: **2026-12-19** (`data/seed.json` → `meta.version 1.0.0`).

## 1. Metodología

1. **Precio en rango bajo local cuando existe referencia salvadoreña verificada.**
   Se toma el importe más bajo publicado para la pieza o su equivalente cercano.
2. **Si no hay referencia local**, el precio se fija como **tentativo** con un rango
   regional o internacional de contexto, y la ficha lo dice de forma explícita.
3. **Nunca se inventan especificaciones, compatibilidades ni materiales.** Lo que no
   está respaldado por una fuente aparece como «por confirmar» o queda fuera del
   catálogo (ver pendientes).
4. **Los precios se guardan en centavos** (`price` en `data/seed.json`) y la app los
   muestra como `$X.XX`; cada uno lleva su nota de alcance («por unidad», «por par»,
   «del kit», «tentativo»).
5. **Referencias, no afirmaciones de disponibilidad.** Las fuentes son páginas
   públicas de terceros que pueden cambiar, cerrarse o actualizar precios. La demo
   no afirma que esos comercios vendan hoy a esos importes.

## 2. Catálogo demo (10 piezas)

| # | Pieza | Precio demo | Nota de precio | Confianza | Precio bajo | Fuentes |
| --- | --- | ---: | --- | --- | --- | ---: |
| 1 | Cocuyo LED T10 | $1.25 | Precio demo por unidad | Identificado | Sí | 2 |
| 2 | Dúo Cocuyos LED T10 | $2.50 | Precio demo por par (2 unidades) | Identificado | Sí | 2 |
| 3 | Bombillo LED T15 con Lupa (Par) | $4.99 | Precio demo por par (2 unidades) | Identificado | Sí | 2 |
| 4 | Par LED Alta Luminosidad 1156/1157 | $8.99 | Precio demo por par (2 unidades) | Identificado | Sí | 1 |
| 5 | Kit Oil Catch Can Anodizado | $28.99 | Precio demo del kit | Identificado | No | 1 |
| 6 | Oil Catch Can Compacto 2 Puertos | $22.99 | Precio demo del kit compacto | Identificado | Sí | 1 |
| 7 | Rotor de Lujo · Tapa Magneto | $18.99 | Precio demo por unidad | Identificado | No | 2 |
| 8 | Regulador de Presión Ajustable | $24.99 | Precio demo de referencia | Identificado | Sí | 1 |
| 9 | Perilla de Cambios Sport 5+R | $6.99 | Precio demo tentativo | **Tentativo** | Sí | 1 |
| 10 | Link de Descenso 5 Posiciones | $12.99 | Precio demo tentativo | **Tentativo** | No | 1 |

**Precios bajos (`#/precios-bajos`):** 7 piezas con `lowPrice: true`, ordenadas de
menor a mayor: $1.25 → $2.50 → $4.99 → $6.99 → $8.99 → $22.99 → $24.99. No implica
descuento ni promoción: es solo una selección por importe.

**Destacados en Inicio (3):** Cocuyo LED T10, Kit Oil Catch Can Anodizado y Rotor de
Lujo · Tapa Magneto (`featured: true`). El resto se ve en el catálogo.

### Distribución por categoría

| Categoría | Subcategorías | Piezas |
| --- | --- | --- |
| Iluminación LED (`iluminacion-led`) | Cocuyos T10 · Focos y pares LED | 4 |
| Rotores de Lujo (`rotores-de-lujo`) | Tapas de magneto | 1 |
| Oil Catch Can (`oil-catch-can`) | Kits completos · Compactos | 2 |
| Ajuste y Estilo (`ajuste-y-estilo`) | Regulación y combustible · Interiores y palancas · Suspensión y detalle | 3 |

## 3. Fuentes por producto

Total: **14 referencias** en 10 piezas. La app muestra esta misma información en
`#/demo/precios` y en la sección «Referencias de precio» de cada ficha.

### 3.1 Cocuyo LED T10 — $1.25 por unidad

- **Platinosv · El Salvador (Facebook)** — «Bombillo LED T10 para tablero de
  carro/moto: blanco $0.75 c/u; color $1.25 c/u».
  <https://www.facebook.com/platinosv/posts/bombillo-led-t10-para-tablero-de-carro-y-motoprecioblanco-075-cu-color-125-cuco/272786957645226/>
- **Platinosv · presentaciones T10** — «Bombillo LED T10 4014-15LED para placa,
  puerta, techo o baúl: $2.00 c/u».
  <https://www.facebook.com/platinosv/posts/bombillo-led-t10-4014-15led-para-luz-de-placa-puerta-techo-o-ba%C3%BAl-%EF%B8%8Ffijo-12v%EF%B8%8Falta/1200446625611088/>

Variantes mostradas: Blanco y Color (las dos opciones que menciona la fuente).
Nota: el precio demo usa el extremo bajo de la referencia local.

### 3.2 Dúo Cocuyos LED T10 — $2.50 por par

- **Platinosv · El Salvador (Facebook)** — misma publicación; el benchmark añade
  «Referencia por par: $1.50–$2.50».
- **Platinosv · presentaciones T10** — misma referencia de $2.00 c/u.

El benchmark de la fuente registra un rango por par de «$1.50–$2.50»; la demo fija
$2.50 por las 2 unidades.

### 3.3 Bombillo LED T15 con Lupa (Par) — $4.99 por par

- **Referencia regional · Instagram** (sin URL pública registrada) — «Bombillo LED
  T15: $2.50 c/u y $5.00 el par (referencia regional, no local)».
- **Distrito Racing · El Salvador** — «Bombillos LED premium: desde $10.00–$25.00
  el par según tipo y función».
  <https://distritoracingsv.com/productos/motocicleta>

El precio demo ($4.99) queda por debajo de la referencia local premium y en línea
con la referencia regional; se documenta que la referencia por unidad/par de T15 es
regional, no salvadoreña.

### 3.4 Par LED Alta Luminosidad 1156/1157 — $8.99 por par

- **Distrito Racing · El Salvador** — «Bombillos LED blancos 1157: $25.00 el par.
  Bombillos LED 1156: desde $10.00».
  <https://distritoracingsv.com/productos/motocicleta>

Variantes: `1156 · Blanco` y `1157 · Blanco`. El precio demo se fija en $8.99 por
par como referencia económica, por debajo de las referencias locales citadas; el
precio es el mismo para ambas variantes y la ficha advierte que 1156 y 1157 no son
intercambiables.

### 3.5 Kit Oil Catch Can Anodizado — $28.99 del kit

- **Publicación local · El Salvador (Facebook)** — «Oil Catch Can publicado a
  $35.00 USD, con envíos a todo el país (San Luis Talpa, La Paz)».
  <https://www.facebook.com/groups/316885148695377/posts/2953487455035120/>

Variantes mostradas: Azul anodizado, Rojo anodizado, Morado anodizado y Negro. La
ficha aclara que la disponibilidad de acabados está por confirmar.

### 3.6 Oil Catch Can Compacto 2 Puertos — $22.99 del kit compacto

- **Publicación local · El Salvador (Facebook)** — misma referencia de $35.00 USD;
  el benchmark indica que «no se encontró precio local específico para el formato
  compacto».

Variantes mostradas: Negro y Azul. La pieza figura como identificada, pero la
capacidad y el diámetro exacto de los conectores están marcados «por confirmar con
proveedor» (y la nota técnica lo repite).

### 3.7 Rotor de Lujo · Tapa Magneto — $18.99 por unidad

- **Referencias regionales · TikTok** (sin URL pública registrada) — «Rotor de lujo
  anunciado desde $20.00 USD».
- **Nipon Power · ficha de producto** — «Tapa de rotor de lujo magnética, diseño
  turbina, para AKT NKD 125. Referencia regional de precio superior a esta demo».
  <https://niponpower.co/products/tapa-de-rotor-de-lujo-magnetica-akt-nkd-125-diseno-turbina-colores-np-r22>

Variantes: Azul, Morado, Negro, Rojo, Plata y Tornasol. Las dos primeras tienen
nota «Color de referencia»; las demás, «Color ilustrativo; disponibilidad por
confirmar» y Tornasol «Acabado multicolor de referencia». La única compatibilidad
citada en todo el catálogo (AKT NKD 125) proviene de la ficha de Nipon Power y la
ficha la atribuye a esa fuente.

### 3.8 Regulador de Presión Ajustable — $24.99 de referencia

- **Importec SV · El Salvador** — «Regulador de presión de gasolina universal
  genérico: $32.00 USD. Las versiones ajustables de gama alta en El Salvador se
  cotizan muy por encima de esta referencia».
  <https://importecsv.com/producto/regulador-presion-de-gasolina-universal-generico/>

Variantes: `Rojo / Azul` y `Negro / Rojo`. La ficha aclara que la configuración
exacta del kit (mangueras y conectores) y la presión de trabajo están por confirmar
con el proveedor, y que la instalación requiere calibrar presión y revisar fugas.

### 3.9 Perilla de Cambios Sport 5+R — $6.99 (tentativo)

- **Estado:** tentativo. Motivo registrado: «La pieza se identifica como perilla de
  cambios por las capturas, pero el modelo exacto y las roscas están por
  confirmar».
- **Referencia regional · perillas universales** (sin URL) — «Perillas universales
  económicas: rango aproximado de $6.00–$15.00 USD. Sin referencia local
  salvadoreña verificada para este modelo».

Variante única mostrada: `Negro / Rojo`. Aparece en precios bajos con la etiqueta
«Por confirmar» y aviso ámbar en la ficha.

### 3.10 Link de Descenso 5 Posiciones — $12.99 (tentativo)

- **Estado:** tentativo. Motivo registrado: «Las barras multiperforadas de las
  capturas se interpretan como bieletas de descenso, pero la pieza y su
  compatibilidad no están confirmadas».
- **Referencia internacional · gama alta** — «Links de descenso CNC de marca: desde
  $145–$205 USD aprox. Sin referencia local verificada para el producto de la
  demo». <https://motosport.com/zeta-lowering-link>

Variantes: Negro y Rojo. La ficha aclara que las referencias internacionales de
links CNC de marca son mucho más caras ($145–$205 o más) y que el monto demo no
debe tomarse como cotización.

### Fuentes sin URL

Tres referencias (Instagram, TikTok y perillas universales) no tienen URL pública
registrada en el catálogo. La app las muestra con la etiqueta «Sin enlace público de
verificación» y no crea enlaces vacíos. Antes de publicar conviene localizarlas o
retirarlas.

## 4. Pendientes explícitos (7)

Viven en `#/demo/pendientes` y **no** forman parte del catálogo ni de los precios:

| Estado | Pendiente | Motivo |
| --- | --- | --- |
| Por identificar | Tapas circulares «MODE POWER» | Aparecen tapas rojas redondas con la leyenda MODE POWER; no se confirmó si son tapas de aceite, de depósito u otro accesorio. |
| Fuera de catálogo | Tornillería, empaques y piezas sueltas | Las capturas muestran tornillos, arandelas y empaques junto a los kits; no se les asignó producto ni precio individual. |
| Tentativo | Barras multiperforadas | Se interpretan como links de descenso de 5 posiciones; falta confirmar si son para moto y a qué modelo corresponden. |
| Tentativo | Perilla de cambios | Se identifica como pomo 5+R, pero faltan marca, material y roscas para una ficha definitiva. |
| Por confirmar | Modelos y compatibilidades | No se inventaron aplicaciones exactas; las fichas indican «por confirmar» donde no hay fuente (salvo AKT NKD 125 citada desde Nipon Power). |
| Pausado | Canales comerciales | WhatsApp, envíos, pagos, stock y datos de contacto quedan fuera de esta etapa. |
| Antes de publicar | Imágenes propias | Sustituir fotos de terceros y referencias generadas por fotografía propia del producto real. |

## 5. Imágenes y créditos (11)

`#/demo/imagenes` lista 11 archivos con su uso, tipo, fuente y enlace cuando existe.

### 5.1 Referencias visuales generadas para esta demo en Stitch (IA) — 4

| Archivo | Uso |
| --- | --- |
| `assets/img/hero-rotor.jpg` | Imagen principal de Inicio |
| `assets/img/rotor-lujo.jpg` | Rotor de Lujo · tarjeta y detalle |
| `assets/img/catch-can-kit.jpg` | Kit Oil Catch Can Anodizado |
| `assets/img/led-t10-duo.jpg` | Dúo Cocuyos LED T10 |

Se generaron en Stitch (proyecto «Accesorios Tuning — Inicio (demo)») a partir del
brief aprobado. **No son fotos del producto real**: se acreditan como referencia
visual y deben reemplazarse antes de publicar.

### 5.2 Fotos de producto de terceros (referencia) — 7

| Archivo | Uso en la demo | Fuente |
| --- | --- | --- |
| `assets/img/catch-can-compact.jpg` | Oil Catch Can Compacto 2 Puertos | Listado de producto en Amazon |
| `assets/img/led-t10-unit.jpg` | Cocuyo LED T10 | Max Inc Moto · 12V T10 W5W Projector LED Bulb |
| `assets/img/led-t15.jpg` | Bombillo LED T15 con Lupa (Par) | Senzeal Auto · T15 W16W LED Light Bulb |
| `assets/img/led-1157.jpg` | Par LED Alta Luminosidad 1156/1157 | UP Auto · LED 1157 bulb pair |
| `assets/img/regulador-presion.jpg` | Regulador de Presión Ajustable | Parts Agent · Universal Adjustable Fuel Pressure Regulator Gauge Kit |
| `assets/img/perilla-cambios.jpg` | Perilla de Cambios Sport 5+R | Walmart Marketplace · 5-Speed Black Round Ball Shift Knob |
| `assets/img/link-descenso.jpg` | Link de Descenso 5 Posiciones | Voodoo Moto · BUSA lowering links |

Las imágenes son ilustrativas: pueden no coincidir exactamente con el producto que
se comercialice. Los enlaces originales completos están en `data/seed.json`
(`imageCredits[].url`) y visibles en `#/demo/imagenes` y en el crédito de cada
ficha.

**Retoques aplicados (2026-12-19).** Las 7 fotos de terceros se normalizaron a
1408×880 sobre un lienzo gris claro radial con sombra suave. Además:

- `led-t10-unit.jpg`, `led-t15.jpg` y `led-1157.jpg`: se retiraron bandas, marcos
  y marcas de agua o logotipos del proveedor.
- `perilla-cambios.jpg`: se retiró la leyenda ajena al producto y se reconstruyó
  el patrón de cambios de 5 velocidades + reversa con los dígitos 1–5 y R.
- `catch-can-compact.jpg`: se retiró el recuadro de motor y se recompuso el kit
  (caneca con horquilla y accesorios) sobre el fondo uniforme.
- `regulador-presion.jpg`: se recortó y centró el kit completo sobre el fondo
  uniforme.
- `link-descenso.jpg`: se retiraron los logotipos y el texto del proveedor sobre
  el metal, conservando la geometría de las piezas.

Los retoques son visuales (fondo, marcas de terceros y limpieza); no se añadieron
piezas, medidas ni especificaciones al catálogo. Las fotos siguen siendo
referencias de terceros y deben reemplazarse por fotografía propia antes de
publicar. La antigua foto real del rotor (`rotor-lujo-real.jpg`, con marca de agua
de Nipon Power) se retiró de la galería y de los créditos; el producto conserva
su referencia visual de Stitch.

## 6. Antes de publicar (checklist de contenido)

- [ ] Confirmar marca/modelo/roscas de la perilla y la bieleta; actualizar
      `confidence` a `identificado` solo con fuente.
- [ ] Definir aplicación de las barras multiperforadas y de las piezas «MODE POWER».
- [ ] Confirmar capacidades, conexiones y acabados disponibles de los catch can.
- [ ] Reemplazar las 4 imágenes generadas por IA y las 7 fotos de terceros por
      fotografía propia; actualizar `imageCredits`.
- [ ] Localizar o retirar las 3 fuentes sin URL pública.
- [ ] Sustituir los precios demo por precios reales con su nota de alcance.
- [ ] Añadir los canales comerciales que correspondan (fuera de esta demo).
