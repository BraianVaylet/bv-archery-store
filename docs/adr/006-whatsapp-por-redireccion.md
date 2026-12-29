# 006 — WhatsApp por redirección del servidor

**Contexto.** El comprador necesita escribirle al vendedor en un toque. Si el número está en la página o en la API, un programa junta todos en minutos.

**Decisión.** El botón es un link a `/p/:shortId/whatsapp`. El servidor busca el número en ese momento, aplica un límite por IP y responde con una redirección a `wa.me`.

**Alternativas**

- **Número en el JSON.** Trivial de recolectar.
- **Pedirlo por JavaScript y después abrir WhatsApp.** Safari bloquea ventanas que se abren después de una espera.
- **Pedir cuenta para contactar.** Protege más, a costa de perder compradores. Queda como respuesta si hay abuso.

**Consecuencias.** Funciona sin JavaScript y como un link común. El número se ve en WhatsApp, que es lo que el producto necesita. La protección es un límite, no una barrera.
