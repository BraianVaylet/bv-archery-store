# 005 — Link de calificación firmado, de un uso y con cuenta

**Contexto.** Después de vender, el vendedor comparte un link para que lo califiquen. El link pasa por un chat: puede reenviarse, y WhatsApp lo abre solo para armar la vista previa.

**Decisión**

- Un link por venta, para una sola calificación, con vencimiento a los 90 días.
- Hace falta cuenta con correo verificado, distinta de la del vendedor.
- El link es `{venta}.{firma}`, con HMAC-SHA256 y un secreto del servidor.
- Abrirlo no lo gasta; se gasta al enviar.

**Alternativas**

- **Token al azar guardado con hash.** Igual de seguro, pero no se puede volver a mostrar: «Pedir calificación» tendría que generar otro cada vez.
- **Token guardado en claro.** Se puede volver a mostrar, y una filtración de la base permite calificar por cualquiera.
- **Sin cuenta.** Menos pasos para el comprador, pero el vendedor se califica solo abriendo su propio link. El autor eligió con cuenta.

**Consecuencias.** «Pedir calificación» muestra siempre el mismo link sin guardarlo. Anular una venta lo invalida porque la venta deja de estar vigente. Cambiar el secreto invalida los pendientes.
