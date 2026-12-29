# 001 — API Node propia delante de Supabase

**Contexto.** Supabase permite que el navegador hable directo con la base, protegido por RLS. El pedido incluye Node, exige no tener brechas y necesita vista previa en WhatsApp.

**Decisión.** Un servicio Node con Hono es lo único que habla con Supabase. Sirve la API y la aplicación desde un solo origen. La Data API queda apagada.

**Alternativas**

| Opción | A favor | En contra |
|---|---|---|
| Navegador directo a Supabase | Menos código, sin servidor | RLS queda como única barrera. No se puede limitar el uso ni limpiar fotos del lado del servidor. Los tokens quedan al alcance de JavaScript |
| Next.js | Todo junto, buen SEO | Se aparta del stack de los otros proyectos. Más superficie y más cambios de versión |
| **API Node propia** | Dos barreras, límites, fotos limpias, celular oculto | Un servicio más para mantener y pagar |

**Consecuencias.** Railway cuesta US$ 5 por mes. Si la API se cae, no hay aplicación. El rol de Supabase se reduce a Postgres, Auth y archivos, lo que además facilita mudarse.
