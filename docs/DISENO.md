# Diseño

Sistema visual, componentes y diferencias con la maqueta. Las 18 pantallas de referencia están en [`diseno/mockups/`](diseno/mockups/). Abiertas fuera de su sitio original no cargan las fotos: sirven para medidas, estilos y textos.

---

## 1. Principios

- **La foto manda.** La interfaz es blanca y quieta; el color lo ponen los artículos.
- **La diana es la marca y es útil.** Es el logo, la calificación y el progreso del formulario.
- **El cyan marca acción o selección.** Nunca decora.
- **Una acción principal por pantalla,** siempre al alcance del pulgar.

## 2. Tokens

Viven en `packages/web/src/styles/tokens.css` con nombre por función. Ningún componente usa un color literal: así el tema oscuro será otro juego de valores y no una reescritura. `pnpm lint` lo verifica con `scripts/colors.ts`, y un test compara estas tablas con el archivo.

La paleta, los radios y los tamaños de Tailwind están borrados: solo existen los de acá.

| Token | Valor | Uso |
|---|---|---|
| `--color-accent` | `#1FC3E8` | Botón principal, ítem activo |
| `--color-on-accent` | `#0F1D24` | Texto sobre cyan. **Nunca blanco** |
| `--color-link` | `#00718C` | Links, foco, borde de selección |
| `--color-selected` | `#DCF4FA` | Fondo de chip elegido |
| `--color-text` | `#0F1D24` | Texto principal |
| `--color-text-muted` | `#52656E` | Texto secundario |
| `--color-placeholder` | `#5F727B` | Texto de ejemplo en campos |
| `--color-border-control` | `#82939B` | Borde de campos y chips |
| `--color-line` | `#E1E8EB` | Separadores |
| `--color-ring-empty` | `#A9BBC2` | Anillo de diana sin completar |
| `--color-surface` | `#FFFFFF` | Fondo |
| `--color-surface-1` | `#F3F7F8` | Bloques |
| `--color-surface-2` | `#EDF3F5` | Fondo de foto |
| `--color-surface-3` | `#E6EDF0` | Esqueletos |
| `--color-danger` | `#A8321F` | Errores y borrar |
| `--score-1` | `#BDEBF6` | Anillo de calificación, el de afuera |
| `--score-2` | `#7FD9EE` | Anillo de calificación |
| `--score-3` | `#1FC3E8` | Anillo de calificación |
| `--score-4` | `#00718C` | Anillo de calificación |
| `--score-5` | `#0F1D24` | Centro |

Las medidas que acompañan al texto van en `rem`, para que crezcan con él.

| Medida | Valor | Uso |
|---|---|---|
| `--radius-box` | `14px` | Campos y miniaturas |
| `--radius-photo` | `18px` | Fotos |
| `--radius-card` | `20px` | Tarjetas y bloques |
| `--radius-dialog` | `24px` | Diálogos |
| `--radius-pill` | `999px` | Botones, chips y buscador |
| `--spacing-control` | `2.75rem` | Alto mínimo de chips y controles: 44 |
| `--spacing-button` | `3.25rem` | Alto mínimo de botones: 52 |
| `--container-phone` | `30rem` | Ancho del contenido en celular: 480 |
| `--container-desktop` | `80rem` | Ancho del contenido en escritorio: 1280 |

**Foco:** `outline: 3px solid var(--color-link)`, separado 2 px. Está fuera de las capas de Tailwind, así ninguna clase puede apagarlo.

## 3. Contraste

Calculado con la fórmula de WCAG 2.2 sobre los valores de arriba.

| Par | Color | Fondo | Relación | Mínimo | |
|---|---|---|---|---|---|
| Texto / blanco | `text` | `surface` | 17,19 | 4,5 | Pasa |
| Secundario / blanco | `text-muted` | `surface` | 6,10 | 4,5 | Pasa |
| Secundario / superficie 1 | `text-muted` | `surface-1` | 5,65 | 4,5 | Pasa |
| Link / blanco | `link` | `surface` | 5,61 | 4,5 | Pasa |
| Link / seleccionado | `link` | `selected` | 4,91 | 4,5 | Pasa |
| Texto / cyan | `on-accent` | `accent` | 8,21 | 4,5 | Pasa |
| Placeholder / blanco | `placeholder` | `surface` | 5,02 | 4,5 | Pasa |
| Error / blanco | `danger` | `surface` | 6,69 | 4,5 | Pasa |
| Borde de control / blanco | `border-control` | `surface` | 3,18 | 3 | Pasa |
| **Blanco / cyan** | `surface` | `accent` | **2,09** | 4,5 | **Prohibido** |
| Anillo vacío / blanco | `ring-empty` | `surface` | 1,99 | 3 | No alcanza solo: siempre va con un número o texto al lado |

## 4. Tipografía

- **Red Hat Display** 700 y 800: títulos y precios.
- **Red Hat Text** 400, 500 y 700: todo lo demás.
- Servidas por la app, `font-display: swap`, subconjunto latino, con la de títulos precargada. Mientras baja se ve Arial, ajustada al mismo ancho.

| Uso | Token | Celular | Escritorio |
|---|---|---|---|
| Título de pantalla | `--text-title` | 26–34 | 48–52 |
| Precio en la publicación | `--text-price` | 26 | 34 |
| Título de sección o de diálogo | `--text-heading` | 21 | 21 |
| Cuerpo y campos | `--text-body` | 16 | 16 |
| Secundario | `--text-secondary` | 14 | 14 |
| Etiqueta mínima | `--text-label` | 12 | 12 |

Los tamaños van en `rem` y nadie fija el de `html`: la página sigue el tamaño de letra del sistema (`<meta name="text-scale">`).

Los campos no bajan de 16 px: con menos, Safari hace zoom al enfocarlos.

## 5. Componentes

Se ven todos juntos en `/gallery.html` con `pnpm dev`. Esa página no va en el build.

| Componente | Notas |
|---|---|
| `Button` | Principal (cyan), secundario (borde), texto, peligro. Con estado «en curso». Con el mouse encima se oscurece: aclararlo rompe el contraste |
| `Form` | Si falla, lleva el foco al primer campo con error y lo anuncia |
| `Field` | Etiqueta visible siempre, ayuda, error asociado y caracteres que quedan |
| `Chip` | Botón con `aria-pressed`: tocar el elegido lo quita. Radio solo si siempre hay uno elegido, como la moneda al publicar. Elegido: celeste, borde de 1,5 px y tilde |
| `Logo`, `Rating`, `ProgressDiana` | La diana en SVG de 5 anillos: logo, calificación y progreso. Se completa de afuera hacia el centro y el dato siempre va escrito al lado |
| `RatingInput` | La diana como entrada |
| `SearchBox` | Busca al dejar de escribir, con Enter o al salir del campo |
| `CategoryStrip` | Atajo del filtro. En el celular entran cuatro y media: la cortada muestra que hay más |
| `FilterFields` | Los mismos filtros en la pantalla del celular y en el panel de escritorio, desde 1024 px. Una lista de más de diez muestra ocho, las elegidas y «Ver todas (24)» |
| `OtherCurrencyNotice` | Cuántas quedaron afuera por la moneda, y el botón para cambiarla |
| `ListingCard` | Toda la tarjeta es un solo link, con el título como nombre accesible |
| `PhotoGallery`, `PhotoUploader` | Reordenar con arrastre y con botones «Mover antes» y «Mover después» |
| `SellerSummary` | Diana, promedio, cantidad, publicaciones y ventas |
| `Dialog` | `<dialog>` nativo. Foco adentro, Escape cierra, vuelve al origen |
| `BottomNav`, `TopNav` | 4 destinos, con `aria-current`. Barra: pastilla cyan de 52×32 en el activo. Encabezado, desde 768 px: activo celeste y «Vender» como botón |
| `Page`, `PageTitle` | Título de la pantalla y de la pestaña. Al cambiar de pantalla recibe el foco |
| `Skeleton`, `EmptyState`, `ErrorState` | Los tres estados que toda pantalla define |
| `Toast` | Confirmaciones, en una región `role="status"`. Nunca para errores que haya que corregir |

**La diana como logo:** `viewBox` de 48, círculos concéntricos de radio 24 cyan, 19 blanco, 14 tinta, 9 cyan y 4 blanco. Sobre fondo oscuro es igual; hay variantes sobre cyan y de un solo color. Los íconos de la pestaña y de la pantalla de inicio salen de los mismos radios y tokens: si cambian, `pnpm iconos`.

**La diana como entrada de calificación:** mide 272 px. El 5 es el centro. Es la forma vistosa; los botones del 1 al 5 son la forma accesible y ambos cambian el mismo valor. Los botones forman un grupo de radio con nombre.

**Grilla de Explorar:** 2 columnas en celular; si el total es impar, la primera ocupa las dos con proporción 8:5. Cuenta el total y no lo que ya se cargó, para que «Ver más» no mueva lo de arriba. En escritorio, columnas de 240 px como mínimo. Las fotos reservan su espacio antes de cargar.

**Filtros puestos:** en el celular, un número sobre el botón de filtros. En escritorio, un chip por filtro arriba de la lista; tocarlo lo quita. Cada valor cuenta como uno, y el precio con su moneda también.

**Botón fijo abajo:** una pantalla que lo tenga lleva `handle: { hasOwnActions: true }` en su ruta. En el celular se van el encabezado y la barra de navegación.

## 6. Cambios respecto de la maqueta

La maqueta es anterior a este pedido. Donde difieren, manda la spec.

| Pantalla | En la maqueta | En el producto |
|---|---|---|
| Explorar, Filtros, Publicar | Otra lista de categorías | Las 13 del pedido |
| Filtros, Publicar | «Tipo de arco», uno | «Disciplina», varias |
| Filtros | Sin provincia ni moneda | Se suman las dos |
| Filtros | Encabezado fijo | Se va al desplazarse: con el pie fijo quedaba poco lugar para elegir |
| Publicar | Hasta 8 fotos | Hasta 4 |
| Publicar | Solo pesos | Selector pesos / dólares |
| Publicar | Ubicación en el paso 2 | En el paso 1, obligatoria: provincia y localidad |
| Publicar | «Teléfono» | «Celular» |
| Publicar | Sin año ni datos libres | Se suman «Año» y «Agregar otro dato»: material, color, potencia |
| Publicación, Mis ventas | Sección «Preguntas» | No está en la v1 (spec 009) |
| Ingresar | «vender, preguntar y calificar» | «vender y calificar» |
| Mis ventas | «¿Quién la compró?» con lista de personas | Confirmación y «Pedir calificación» con link |
| Publicación | «Vende» con calificación | Se suman publicaciones y ventas |
| Vendedor | Botón «Calificar» | No está: se califica solo con el link |
| Calificar | Puntaje ya elegido | Sin elegir (CAL-A7) |

## 7. Pantallas sin maqueta

Se arman con los componentes de §5 y se revisan en el celular antes de cerrar la tarea.

| Pantalla | Base |
|---|---|
| Verificar el código | Estructura de Ingresar. Un solo campo con `autocomplete="one-time-code"` e `inputmode="numeric"` |
| Recuperar la contraseña | Igual, en dos pasos |
| Tu cuenta | Lista simple. «Borrar mi cuenta» al final, separada |
| Link de calificación usado, vencido, propio o inválido | `EmptyState` con diana apagada |
| Editar publicación | Publicar, en una sola página |
| Foto ampliada | `Dialog` a pantalla completa, fondo tinta |
| Reportar | `Dialog` con opciones |
| No encontrada, sin conexión | `EmptyState` |
| Términos y privacidad | Texto, ancho máximo de 65 caracteres |

## 8. Accesibilidad

- WCAG 2.2 AA. axe corre en CI sobre cada pantalla.
- El foco pasa al título al cambiar de ruta, y el título de la pestaña cambia.
- Foto de una publicación: el texto alternativo es «{título}, foto 2 de 4».
- La cantidad de resultados se anuncia al filtrar.
- La barra inferior nunca tapa el elemento enfocado (`scroll-padding-bottom`).
- Con zoom al 200 % no se pierde nada.
- Movimiento solo en `transform` y `opacity`, hasta 200 ms, y nada con «reducir movimiento».

## 9. Voz

Voseo, frases cortas y verbos concretos: «Publicar», «Marcar vendida», «Pedir calificación». Un botón se llama igual en todas las pantallas. Un error dice qué pasó y qué hacer. Sin signos de exclamación, salvo en el mensaje de WhatsApp que manda el vendedor.
