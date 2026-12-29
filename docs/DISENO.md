# Diseño

Sistema visual, componentes y diferencias con la maqueta. Las 18 pantallas de referencia están en [`diseno/mockups/`](diseno/mockups/). Abiertas fuera de su sitio original no cargan las fotos: sirven para medidas, estilos y textos.

---

## 1. Principios

- **La foto manda.** La interfaz es blanca y quieta; el color lo ponen los artículos.
- **La diana es la marca y es útil.** Es el logo, la calificación y el progreso del formulario.
- **El cyan marca acción o selección.** Nunca decora.
- **Una acción principal por pantalla,** siempre al alcance del pulgar.

## 2. Tokens

Viven en `packages/web/src/styles/tokens.css` con nombre por función. Ningún componente usa un color literal: así el tema oscuro será otro juego de valores y no una reescritura.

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
| `--color-surface-1`, `-2`, `-3` | `#F3F7F8`, `#EDF3F5`, `#E6EDF0` | Bloques, fondo de foto, esqueletos |
| `--color-danger` | `#A8321F` | Errores y borrar |
| `--score-1` a `--score-5` | `#BDEBF6` `#7FD9EE` `#1FC3E8` `#00718C` `#0F1D24` | Anillos de calificación |

| Medida | Valores |
|---|---|
| Radios | 14 · 18 (fotos) · 20 · 24 · 999 (botones, chips y campos) |
| Altos | Botón 52 · chips y controles 44 como mínimo |
| Anchos | Contenido en celular 480 · escritorio 1280 |
| Foco | `outline: 3px solid var(--color-link)`, separado 2 px |

## 3. Contraste

Calculado con la fórmula de WCAG 2.2 sobre los valores de arriba.

| Par | Relación | Mínimo | |
|---|---|---|---|
| Texto / blanco | 17,19 | 4,5 | Pasa |
| Secundario / blanco | 6,10 | 4,5 | Pasa |
| Secundario / superficie 1 | 5,65 | 4,5 | Pasa |
| Link / blanco | 5,61 | 4,5 | Pasa |
| Link / seleccionado | 4,91 | 4,5 | Pasa |
| Texto / cyan | 8,21 | 4,5 | Pasa |
| Placeholder / blanco | 5,02 | 4,5 | Pasa |
| Error / blanco | 6,69 | 4,5 | Pasa |
| Borde de control / blanco | 3,18 | 3 | Pasa |
| **Blanco / cyan** | **2,09** | 4,5 | **Prohibido** |
| Anillo vacío / blanco | 1,99 | 3 | No alcanza solo: siempre va con un número o texto al lado |

## 4. Tipografía

- **Red Hat Display** 700 y 800: títulos y precios.
- **Red Hat Text** 400, 500 y 700: todo lo demás.
- Servidas por la app, `font-display: swap`, subconjunto latino, con la de títulos precargada.

| Uso | Celular | Escritorio |
|---|---|---|
| Título de pantalla | 26–34 | 48–52 |
| Precio en la publicación | 26 | 34 |
| Cuerpo y campos | 16 | 16 |
| Secundario | 14 | 14 |
| Etiqueta mínima | 12 | 12 |

Los campos no bajan de 16 px: con menos, Safari hace zoom al enfocarlos.

## 5. Componentes

| Componente | Notas |
|---|---|
| `Button` | Principal (cyan), secundario (borde), texto, peligro. Con estado «en curso» |
| `Field` | Etiqueta visible siempre, ayuda, error asociado y contador |
| `Chip` | Botón con `aria-pressed`, o radio si es de un solo valor. Elegido: celeste, borde de 1,5 px y tilde |
| `Diana` | SVG de 5 anillos. Variantes: logo, calificación, progreso, entrada |
| `ListingCard` | Toda la tarjeta es un solo link, con el título como nombre accesible |
| `PhotoGallery`, `PhotoUploader` | Reordenar con arrastre y con botones «Mover antes» y «Mover después» |
| `SellerSummary` | Diana, promedio, cantidad, publicaciones y ventas |
| `Dialog` | `<dialog>` nativo. Foco adentro, Escape cierra, vuelve al origen |
| `BottomNav`, `TopNav` | 4 destinos. Activo: pastilla cyan de 52×32 y `aria-current` |
| `Skeleton`, `EmptyState`, `ErrorState` | Los tres estados que toda pantalla define |
| `Toast` | Confirmaciones, en una región `role="status"`. Nunca para errores que haya que corregir |

**La diana como logo:** `viewBox` de 48, círculos concéntricos de radio 24 cyan, 19 blanco, 14 tinta, 9 cyan y 4 blanco. Hay variantes sobre fondo oscuro, sobre cyan y de un solo color.

**La diana como entrada de calificación:** mide 272 px. El 5 es el centro. Es la forma vistosa; los botones del 1 al 5 son la forma accesible y ambos cambian el mismo valor. Los botones forman un grupo de radio con nombre.

**Grilla de Explorar:** 2 columnas en celular; si la cantidad es impar, la primera ocupa las dos con proporción 8:5. En escritorio, columnas de 240 px como mínimo. Las fotos reservan su espacio antes de cargar.

## 6. Cambios respecto de la maqueta

La maqueta es anterior a este pedido. Donde difieren, manda la spec.

| Pantalla | En la maqueta | En el producto |
|---|---|---|
| Explorar, Filtros, Publicar | Otra lista de categorías | Las 13 del pedido |
| Filtros, Publicar | «Tipo de arco», uno | «Disciplina», varias |
| Filtros | Sin provincia ni moneda | Se suman las dos |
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
