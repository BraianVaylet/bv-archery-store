# Spec 004 — Publicación

> **Estado:** lista. **Diseño:** [`Publicacion`](../../docs/diseno/mockups/Publicacion.dc.html), [`EscPublicacion`](../../docs/diseno/mockups/EscPublicacion.dc.html), sin la sección Preguntas.

## Por qué

Acá se decide la compra. Hay que ver bien el artículo, saber quién vende y pasar a WhatsApp en un toque.

## Historias

- **US1** — Como comprador, quiero ver toda la información del artículo.
- **US2** — Como comprador, quiero escribirle al vendedor por WhatsApp sin copiar números.
- **US3** — Como cualquiera, quiero compartir la publicación y que se vea bien en el chat.

## Criterios de aceptación

### Contenido

- **DET-A1** — Muestra fotos, título, precio, estado, localidad, antigüedad, descripción y ficha con todos los datos cargados. Los datos vacíos no aparecen.
- **DET-A2** — Las fotos se recorren con miniaturas y deslizando, con «2 de 4». Tocar la foto la amplía.
- **DET-A3** — El bloque «Vende» muestra nombre, calificación con cantidad, publicaciones y ventas, y lleva al perfil.
- **DET-A4** — El precio y «Escribir por WhatsApp» quedan siempre a mano: barra fija abajo en el celular, columna lateral en escritorio.

### WhatsApp

- **DET-A5** — «Escribir por WhatsApp» no requiere cuenta y abre el chat con el vendedor con este texto: «Hola {nombre}, vi tu publicación "{título}". ¿Sigue disponible? {link}».
- **DET-A6** — El número no está en el HTML, en las respuestas de la API ni en los logs. Lo resuelve el servidor en el momento.
- **DET-A7** — Hay un tope de contactos por dirección de red. Al pasarlo: «Demasiadas consultas seguidas. Probá en un rato.».
- **DET-A8** — «Compartir por WhatsApp» abre WhatsApp para elegir a quién, con título, precio y link.
- **DET-A9** — El link compartido muestra foto, título y precio en la vista previa del chat.

### Según quién mira y el estado

- **DET-A10** — El dueño ve «Editar» en lugar de «Escribir por WhatsApp».
- **DET-A11** — Vendida: marca «Vendida» sobre la foto y sin botón de contacto. En su lugar, «Ver más de {categoría}».
- **DET-A12** — Eliminada u oculta: «Esta publicación ya no está», con «Ir a explorar», y estado 404.
- **DET-A13** — «Reportar» está disponible para cualquiera menos el dueño (spec 008).

## Casos borde

- El título cambia después de compartir: el link viejo sigue andando.
- Título con comillas, `<` o emojis: se ve igual en la página y en la vista previa, sin romper el HTML.
- WhatsApp no instalado: se abre WhatsApp Web.
- La publicación se vende entre que se abre y se toca el botón: vuelve a la publicación, ya como vendida.
- Descripción con una palabra larguísima: corta, no desborda.

## Fuera de alcance

Preguntas públicas (spec 009), publicaciones similares, contador de visitas.
