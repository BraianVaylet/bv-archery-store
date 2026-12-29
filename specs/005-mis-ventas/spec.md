# Spec 005 — Mis ventas

> **Estado:** lista. **Diseño:** [`MisVentas`](../../docs/diseno/mockups/MisVentas.dc.html), [`MisVentasVendida`](../../docs/diseno/mockups/MisVentasVendida.dc.html), [`EscMisVentas`](../../docs/diseno/mockups/EscMisVentas.dc.html). Sin preguntas ni la elección del comprador: ver [`DISENO.md`](../../docs/DISENO.md) §6.

## Por qué

El vendedor necesita un lugar para mantener al día lo que publicó y convertir cada venta en reputación.

## Historias

- **US1** — Como vendedor, quiero ver todas mis publicaciones y su estado.
- **US2** — Como vendedor, quiero editarlas, borrarlas o marcarlas vendidas.
- **US3** — Como vendedor, quiero pedirle una calificación a quien me compró.

## Criterios de aceptación

### Lista

- **MIS-A1** — Muestra solo las propias, separadas en «A la venta» y «Vendidas», con la cantidad en cada una.
- **MIS-A2** — Cada una lleva portada, título, precio y estado. Las vendidas, además, «Todavía no te calificó» o «Te calificó con 5».
- **MIS-A3** — Arriba se ve la reputación propia: calificación, ventas y publicaciones.
- **MIS-A4** — Sin publicaciones: «Todavía no publicaste nada.», con «Vender».

### Editar y borrar

- **MIS-A5** — «Editar» abre el formulario con los datos cargados, con las reglas de la spec 002. Editar no cambia la fecha de publicación.
- **MIS-A6** — Una vendida no se edita.
- **MIS-A7** — «Borrar» pide confirmación: «¿Borrar "{título}"? No se puede deshacer.». Desaparece para todos y se borran sus fotos y su celular.
- **MIS-A8** — Borrar una vendida conserva la venta y su calificación.

### Marcar vendida

- **MIS-A9** — «Marcar vendida» pide confirmación: «Deja de aparecer en Explorar y ya no te van a poder escribir.».
- **MIS-A10** — Al confirmar aparece «Pedir calificación»: «Mandale este link a quien te compró. Sirve una sola vez.».
- **MIS-A11** — El botón abre WhatsApp para elegir a quién, con: «¡Gracias por tu compra! ¿Me dejás una calificación por "{título}"? {link}».
- **MIS-A12** — «Pedir calificación» sigue disponible en «Vendidas» hasta que la califiquen o venza. Siempre comparte el mismo link.
- **MIS-A13** — «Volver a publicar» devuelve la publicación a «A la venta», anula la venta e invalida el link. Solo si todavía no la calificaron.

## Casos borde

- Marcar vendida en dos pestañas: una sola venta.
- Volver a publicar justo cuando el comprador califica: gana lo que llegó primero; el otro ve un mensaje claro.
- Pedir la acción sobre una publicación ajena: se responde como si no existiera.
- Marcar vendida de nuevo después de reabrir: es otra venta, con otro link.
- Volver a publicar conserva la fecha original: no sirve para subir en la lista.
- Venció el link (90 días): «El link venció» y desaparece el botón.

## Fuera de alcance

Pausar publicaciones, estadísticas de visitas, acciones sobre varias a la vez.
