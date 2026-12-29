# 008 — Correo con SMTP propio

**Contexto.** Crear una cuenta manda un código por correo. El servicio incluido en Supabase manda 2 correos por hora y solo a miembros del equipo del proyecto: sirve para probar, no para abrir.

**Decisión.** Configurar un proveedor SMTP propio en Supabase Auth antes de abrir la app. Códigos de 6 dígitos en lugar de links.

**Alternativas de proveedor,** para resolver en `DEC-6`. Los cupos se confirman ahí, antes de elegir:

| | Resend | Brevo |
|---|---|---|
| Cupo gratuito | 100 por día, 3.000 por mes | 300 por día |
| Dominio propio | Obligatorio | Recomendado; admite un remitente verificado |
| Marca del proveedor | No | Puede agregarla |

**Recomendación:** comprar un dominio y usar Resend. Un correo que sale de un dominio propio con SPF, DKIM y DMARC llega; uno que sale de una casilla personal suele caer en spam, y acá el correo es la puerta de entrada.

**Consecuencias.** El cupo diario limita los registros por día. Hace falta frenar registros automáticos (`BL-1` si aparece abuso).
