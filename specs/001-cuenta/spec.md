# Spec 001 — Cuenta

> **Estado:** lista. **Diseño:** [`Ingresar`](../../docs/diseno/mockups/Ingresar.dc.html), [`EscIngresar`](../../docs/diseno/mockups/EscIngresar.dc.html). Verificar, recuperar y «Tu cuenta» no tienen maqueta: ver [`DISENO.md`](../../docs/DISENO.md) §7.

## Por qué

Para vender y para calificar hace falta saber que detrás hay una persona con un correo real. Para comprar no: pedir cuenta ahí solo espanta compradores.

## Historias

- **US1** — Como persona nueva, quiero crear mi cuenta con mi correo, para publicar.
- **US2** — Como usuario, quiero ingresar con correo y contraseña.
- **US3** — Como usuario que olvidó la contraseña, quiero recuperarla con mi correo.
- **US4** — Como usuario, quiero borrar mi cuenta y mis datos.

## Criterios de aceptación

### Crear cuenta

- **CTA-A1** — Pide nombre (2 a 40 caracteres), correo y contraseña. Título «Creá tu cuenta», bajada «La necesitás para vender y calificar.».
- **CTA-A2** — La contraseña tiene entre 8 y 72 caracteres, sin reglas de composición. Si figura en filtraciones públicas: «Esa contraseña apareció en filtraciones. Elegí otra.».
- **CTA-A3** — Al enviar se manda un código de 6 dígitos al correo y se pasa a `/verificar`.
- **CTA-A4** — Si el correo ya tiene cuenta, la pantalla y el tiempo de respuesta son los mismos que con uno nuevo. No se revela que existe.
- **CTA-A5** — Aceptar términos y privacidad es explícito: una casilla sin marcar, con los dos links.

### Verificar

- **CTA-A6** — `/verificar` muestra a qué correo se mandó y un campo para el código, que el teclado del celular puede autocompletar. Con el código correcto queda ingresado y va a su destino.
- **CTA-A7** — Código incorrecto o vencido: «El código no es correcto o venció.». «Mandar otro código» se habilita a los 60 segundos. Debajo: «¿No te llegó? Mirá en correo no deseado. Si ya tenías cuenta, ingresá o recuperá tu contraseña.», que cubre CTA-A4 sin revelar nada.
- **CTA-A8** — Sin verificar el correo no se puede ingresar, publicar ni calificar.

### Ingresar

- **CTA-A9** — Correo inexistente y contraseña incorrecta dan el mismo mensaje: «Correo o contraseña incorrectos.».
- **CTA-A10** — Tras 5 intentos fallidos sobre un correo desde la misma red en 15 minutos: «Demasiados intentos. Probá en unos minutos.». El corte es por correo y red juntos, para que nadie pueda bloquearle la cuenta a otro.
- **CTA-A11** — La sesión dura 30 días desde el último uso y 90 como máximo.
- **CTA-A12** — «Seguir mirando sin cuenta» vuelve a Explorar.

### Recuperar la contraseña

- **CTA-A13** — Siempre responde «Si hay una cuenta con ese correo, te mandamos un código.».
- **CTA-A14** — Con el código se elige una contraseña nueva. Al cambiarla se cierran todas las sesiones y queda ingresado en la actual.

### Tu cuenta

- **CTA-A15** — Muestra nombre, correo y acceso al perfil público. Permite cambiar el nombre y cerrar sesión.
- **CTA-A16** — Cerrar sesión la invalida en el servidor, no solo en el navegador.
- **CTA-A17** — «Borrar mi cuenta» pide la contraseña y explica qué pasa: se borran sus publicaciones, fotos, celulares y calificaciones recibidas. Las calificaciones que dejó quedan como «Usuario eliminado».

## Casos borde

- `Ana@Mail.com ` y `ana@mail.com` son la misma cuenta.
- Cierra la pestaña antes de verificar: al ingresar con la contraseña correcta vuelve a `/verificar` con un código nuevo.
- Nombre con caracteres invisibles o de control: se quitan. Si queda corto, error de campo.
- Nombre de una sola palabra: en las calificaciones se muestra entero, sin inicial.
- Falla el envío del correo: «No pudimos mandar el código. Probá en unos minutos.», sin crear una cuenta a medias.
- No responde el servicio que revisa contraseñas filtradas: el registro sigue y se anota en el log.

## Fuera de alcance

Ingreso con Google, segundo factor, cambio de correo, foto de perfil.
