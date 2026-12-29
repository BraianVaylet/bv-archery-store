# Spec 006 — Calificaciones

> **Estado:** lista. **Diseño:** [`Calificar`](../../docs/diseno/mockups/Calificar.dc.html). Los estados del link no tienen maqueta: ver [`DISENO.md`](../../docs/DISENO.md) §7.

## Por qué

Entre desconocidos, la reputación es lo que permite comprar. Solo sirve si es difícil de inventar: por eso califica únicamente quien recibió el link de una venta, con su cuenta y una vez.

## Historias

- **US1** — Como comprador, quiero contar cómo me fue.
- **US2** — Como futuro comprador, quiero confiar en que las calificaciones son reales.

## Criterios de aceptación

### El link

- **CAL-A1** — Cada venta tiene un link único que no se puede adivinar ni construir a partir de otro.
- **CAL-A2** — Sirve para una sola calificación y vence a los 90 días de la venta.
- **CAL-A3** — Abrirlo no lo gasta. Se gasta al enviar la calificación. Así, la vista previa de WhatsApp no lo consume.
- **CAL-A4** — Sin sesión muestra a quién se va a calificar y por qué artículo, y pide ingresar o crear la cuenta. Después vuelve al mismo link.
- **CAL-A5** — El vendedor que abre su propio link ve «Este link es para quien te compró.», con «Compartir por WhatsApp». No puede calificar.

### Calificar

- **CAL-A6** — Título «¿Cómo te fue con {nombre}?», con el artículo. Puntaje de 1 a 5 en la diana, «Cuanto más al centro, mejor.», y también con botones del 1 al 5: Mala, Regular, Bien, Muy bien, Excelente.
- **CAL-A7** — No hay puntaje preseleccionado. Sin elegir uno no se puede enviar.
- **CAL-A8** — Comentario opcional de hasta 500 caracteres, en texto plano.
- **CAL-A9** — Antes de enviar se avisa: «Tu calificación es pública y va con tu nombre: {Carla M.}. No se puede cambiar.».
- **CAL-A10** — Al enviar: «Gracias. Tu calificación ya se ve en el perfil de {nombre}.».

### Estados del link

- **CAL-A11** — Ya usado: «Esta venta ya tiene su calificación.».
- **CAL-A12** — Vencido: «Este link venció.».
- **CAL-A13** — Inexistente, alterado o anulado: «Este link no es válido.». Los tres casos se ven iguales.

### Dónde se ven

- **CAL-A14** — El promedio y la cantidad aparecen en todas las publicaciones y en el perfil del vendedor, actualizados apenas se envía.
- **CAL-A15** — Nadie edita ni borra una calificación desde la app: ni quien la dejó ni quien la recibió.

## Casos borde

- Dos personas abren el mismo link y envían a la vez: se guarda una; la otra ve CAL-A11.
- Doble toque en «Calificar»: una sola calificación.
- El vendedor crea una segunda cuenta para calificarse: no se puede impedir del todo. Mitigaciones y riesgo aceptado en [`SEGURIDAD.md`](../../docs/SEGURIDAD.md) §9.
- El vendedor borra su cuenta con links pendientes: pasan a CAL-A13.
- Comentario con insultos o datos personales: el moderador puede ocultar el texto y el puntaje queda (spec 008). Se avisa al correo de contacto que figura en los términos.

## Fuera de alcance

Respuesta del vendedor, calificar al comprador, fotos en la calificación.
