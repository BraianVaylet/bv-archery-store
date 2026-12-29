# Spec 007 — Perfil del vendedor

> **Estado:** lista. **Diseño:** [`Vendedor`](../../docs/diseno/mockups/Vendedor.dc.html), [`EscVendedor`](../../docs/diseno/mockups/EscVendedor.dc.html).

## Por qué

Antes de escribir, el comprador quiere saber quién vende y qué dicen los que ya le compraron.

## Historias

- **US1** — Como comprador, quiero ver la reputación completa de un vendedor.
- **US2** — Como comprador, quiero ver qué más vende.

## Criterios de aceptación

- **PER-A1** — Es público y muestra nombre, localidad de su última publicación, mes y año de alta, calificación, ventas y publicaciones.
- **PER-A2** — El detalle de calificaciones muestra promedio, cantidad y cuántas hay de cada puntaje, del 5 al 1.
- **PER-A3** — Aclara «Solo califican quienes le compraron.».
- **PER-A4** — «En venta» lista sus publicaciones activas.
- **PER-A5** — «Qué dicen los compradores» muestra las calificaciones de la más nueva a la más vieja, de a 10: diana, nombre corto, antigüedad, comentario y «Compró: {artículo}».
- **PER-A6** — Sin calificaciones: «Sin calificaciones todavía», en tono neutro. No se muestra 0.
- **PER-A7** — Ni el correo ni el celular aparecen en la página o en la respuesta de la API.

## Casos borde

- Vendedor sin publicaciones activas: «No tiene publicaciones a la venta.».
- Artículo ya borrado: «Compró» usa el título que tenía al venderse.
- Cuenta eliminada o inexistente: «No encontramos a este vendedor», con estado 404.
- Quien calificó borró su cuenta: «Usuario eliminado».
- Promedio 4,96: se muestra «5,0» y el detalle por puntaje deja claro que no todas son 5.

## Fuera de alcance

Foto de perfil, seguir vendedores, insignias.
