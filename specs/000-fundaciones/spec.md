# Spec 000 — Fundaciones

> **Estado:** lista. Comportamiento común a toda la aplicación.

## Por qué

Navegación, errores, estados y formatos tienen que ser iguales en todas las pantallas. Definirlos una vez evita que cada función los invente.

## Mapa de pantallas

| Ruta | Pantalla | Cuenta |
|---|---|---|
| `/` | Explorar | No |
| `/filtros` | Filtros (celular). En escritorio es un panel lateral de `/` | No |
| `/p/:shortId/:slug?` | Publicación | No |
| `/p/:shortId/whatsapp` | Redirección a WhatsApp. La resuelve el servidor | No |
| `/vendedor/:sellerId` | Perfil del vendedor | No |
| `/ingresar`, `/crear-cuenta`, `/verificar`, `/recuperar` | Acceso | Solo sin sesión |
| `/vender` | Publicar, pasos 1 y 2 | Sí |
| `/vender/listo/:shortId` | Publicada | Sí |
| `/mis-ventas` | Mis ventas | Sí |
| `/mis-ventas/:id/editar` | Editar publicación | Sí, dueño |
| `/cuenta` | Tu cuenta | Sí |
| `/calificar/:token` | Calificar | Para enviar. Sin sesión se ve a quién y por qué artículo |
| `/terminos`, `/privacidad` | Legales | No |
| Cualquier otra | No encontrada | No |

## Criterios de aceptación

### Navegación

- **FUN-A1** — En el celular hay una barra inferior fija con «Explorar», «Vender», «Mis ventas» y «Cuenta». En escritorio, los mismos destinos van en el encabezado.
- **FUN-A2** — Entrar sin sesión a una ruta con cuenta lleva a `/ingresar` y, al terminar, devuelve al destino original.
- **FUN-A3** — El destino de vuelta solo puede ser una ruta interna. Cualquier otro valor se ignora y lleva a `/`.
- **FUN-A4** — Una ruta inexistente muestra «No encontramos esta página» con el botón «Ir a explorar» y responde con estado 404.
- **FUN-A5** — «Atrás» conserva filtros, orden y posición de la lista.

### Estados

- **FUN-A6** — Toda pantalla con datos tiene estado de carga (esqueleto), vacío y error. El error siempre ofrece «Reintentar».
- **FUN-A7** — Mientras una acción está en curso, su botón lo indica y un segundo toque no la repite.
- **FUN-A8** — Sin conexión se muestra «Sin conexión. Revisá tu señal y probá de nuevo.» y no se pierde lo escrito.

### Errores

- **FUN-A9** — Los errores de un campo van debajo del campo y se anuncian al lector de pantalla. Al enviar un formulario con errores, el foco va al primero.
- **FUN-A10** — Un error inesperado muestra «Algo salió mal. Probá de nuevo.» con un código corto para reportarlo. Nunca un mensaje técnico.
- **FUN-A11** — Los textos de error salen del catálogo de [`docs/API.md`](../../docs/API.md) §6.

### Formatos

- **FUN-A12** — Pesos: `$ 285.000`. Dólares: `US$ 350`. Sin decimales.
- **FUN-A13** — Fechas relativas hasta 30 días («Hoy», «Ayer», «Hace 3 días»); después, `dd/mm/aaaa`. La fecha es la de Argentina.

### Base

- **FUN-A14** — Funciona sin scroll horizontal desde 320 px.
- **FUN-A15** — Todo se puede usar con teclado y el foco siempre se ve.
- **FUN-A16** — El nombre de la app sale de un único lugar en el código.
- **FUN-A17** — Se respeta «reducir movimiento».

## Casos borde

- Sesión vencida a mitad de un formulario: al enviar se pide ingresar y los datos cargados siguen ahí.
- Dos pestañas, una cierra sesión: la otra lo detecta en la siguiente acción y pide ingresar.
- JavaScript deshabilitado: las publicaciones muestran título, precio y foto por los metadatos; el resto avisa que lo necesita.

## Fuera de alcance

Tema oscuro, uso sin conexión, instalación como app.
