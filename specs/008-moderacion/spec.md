# Spec 008 — Moderación mínima

> **Estado:** propuesta. No estaba en el pedido original; se suma porque la plataforma publica textos y fotos de cualquiera. Falta el visto bueno del autor (`DEC-5`).

## Por qué

Si aparece una estafa, contenido ofensivo o los datos de un tercero, tiene que haber una forma de avisar y de sacarlo en minutos, sin entrar a editar la base a mano.

## Historias

- **US1** — Como usuario, quiero avisar que una publicación está mal.
- **US2** — Como moderador, quiero ocultar una publicación o un comentario.

## Criterios de aceptación

- **MOD-A1** — «Reportar» ofrece: «Parece una estafa», «No es de tiro con arco», «Contenido ofensivo», «Muestra datos personales», «Otro», con detalle opcional de hasta 300 caracteres.
- **MOD-A2** — No requiere cuenta. Tiene un límite por dirección de red y cuenta una vez por publicación.
- **MOD-A3** — Al enviar: «Gracias. Lo vamos a revisar.». El vendedor no se entera de quién reportó.
- **MOD-A4** — Un comando del repositorio lista los reportes abiertos y permite ocultar o restaurar una publicación, u ocultar el comentario de una calificación. Cada acción queda registrada con fecha y motivo.
- **MOD-A5** — Una publicación oculta deja de verse para todos. Su dueño la ve en «Mis ventas» como «Oculta por moderación».
- **MOD-A6** — Reportar nunca oculta nada automáticamente.

## Casos borde

- Reportes en masa contra un vendedor: no tienen efecto por sí solos.
- El dueño edita o borra una oculta: puede borrarla, no editarla.

## Fuera de alcance

Reportar calificaciones desde la app, panel web, suspensión de cuentas desde la app, moderación automática de fotos.
