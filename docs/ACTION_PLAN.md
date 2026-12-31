# Plan de acción

Tareas en orden, cada una pensada para una sesión de trabajo. Se cierran con `/cerrar-tarea <ID>`.

---

## Cómo se usa

- **Estado:** `[ ]` pendiente · `[~]` en curso · `[x]` hecha.
- **Prioridad:** `P0` sin esto no hay v1 · `P1` antes de abrir al público · `P2` después.
- **👤** la hace el autor: cuentas, pagos, credenciales, decisiones.
- **✍️** tiene una parte marcada para que la escriba el autor.
- **Cubre** lista los criterios de las specs que la tarea deja probados.
- Todas incluyen, sin repetirlo: tests primero, gate en verde y documentos al día.
- Se toma la primera tarea sin marcar cuyas dependencias estén hechas. Una por rama, siempre con base en `main`: un PR apilado puede terminar unido a una rama que ya no llega a `main`.

## Vista general

| Fase | Al terminar se puede mostrar |
|---|---|
| **0 · Decisiones y pruebas** | Las tres dudas técnicas resueltas |
| **1 · Fundaciones** | Una página vacía publicada en internet, con CI y la base despierta |
| **2 · Cuenta** | Crear una cuenta real desde el celular |
| **3 · Publicar** | Publicar un artículo con fotos |
| **4 · Explorar y contactar** | Encontrarlo, abrirlo y escribir por WhatsApp |
| **5 · Vender y calificar** | Cerrar una venta y recibir una calificación |
| **6 · Perfil** | La reputación completa del vendedor |
| **7 · Lanzamiento** | La app abierta al público |

```
Cuentas    DEC-3 ► SPK-1     DEC-2 ► DEC-6 ► SPK-2

Base       INF-1 ► SH-1 ► INF-3 ► INF-4 (+ SPK-1)
                     └──► INF-5
           INF-1 ► INF-2
           INF-1 ► UI-1
           INF-2 + INF-4 + INF-5 + UI-1 ► INF-6 ► INF-7

Compartido SH-1 ► SH-2 + SH-3 ► SH-5       SH-1 ► SH-4
Interfaz   UI-1 ► UI-2 + UI-3 ► UI-4 (+ SH-5)

Producto   Fase 2 ► Fase 3 ► Fase 4 ► Fase 5 ► Fase 6 ► Fase 7
```

`INF-1`, `INF-2`, `INF-3`, `INF-5`, `SH-*` y `UI-*` no dependen de ninguna cuenta: se puede empezar por `INF-1` hoy.

---

## Fase 0 — Decisiones y pruebas

### `[x] DEC-1` · Arquitectura y alcance · P0
API Node propia, link de un uso con cuenta, preguntas fuera de la v1. *Cerrada el 2026-12-29; ver [bitácora](BITACORA.md).*

### `[ ] DEC-2` · 👤 Nombre de la app · P0
**Objetivo:** elegir el nombre. Hoy el código usa uno provisorio en `brand.ts`.
**Listo cuando:** el nombre está en la bitácora y no choca con una marca o un dominio existente.
**No frena** el desarrollo; sí `DEC-6` y el lanzamiento.

### `[~] DEC-3` · 👤 Cuentas y proyectos · P0
*2026-12-30: región elegida y proyectos creados. Falta confirmar la verificación en dos pasos y que las contraseñas están en el gestor.*

**Objetivo:** tener dónde correr.
**Pasos:** dos proyectos en Supabase, `dev` y `prod`, región North Virginia (`us-east-1`, [ADR-011](adr/011-base-y-api-en-virginia.md)) · proyecto en Railway · verificación en dos pasos en Supabase, Railway y GitHub.
**Listo cuando:** los proyectos existen y las contraseñas están en tu gestor, no en un archivo.

### `[ ] DEC-4` · 👤 Textos legales y datos personales · P1
**Objetivo:** términos y política de privacidad reales.
**Pasos:** partir del borrador que se arma en `FE-11` · revisar qué exige la ley 25.326, también por tener los datos en Estados Unidos · definir un correo de contacto. Conviene que lo mire un profesional: esto no es asesoramiento legal.
**Listo cuando:** los dos textos están aprobados por vos.

### `[ ] DEC-5` · 👤 Moderación mínima · P1
**Objetivo:** aprobar, recortar o descartar la [spec 008](../specs/008-moderacion/spec.md).
**Recomendación:** aprobarla. Sin ella, sacar una estafa exige editar la base a mano.
**Listo cuando:** la spec dice «lista» o queda descartada, y `BE-13` y `FE-11` ajustadas.

### `[ ] DEC-6` · 👤 Dominio y proveedor de correo · P0
**Depende de:** `DEC-2`. **Referencia:** [ADR-008](adr/008-correo-con-smtp-propio.md).
**Recomendación:** dominio propio y Resend.
**Listo cuando:** el dominio está comprado y verificado en el proveedor, con SPF, DKIM y DMARC.

### `[x] SPK-1` · Conexión, permisos e IP real · P0
*Cerrada el 2026-12-30. Respuestas en [ADR-003](adr/003-rol-propio-y-rls.md) y [ADR-011](adr/011-base-y-api-en-virginia.md). La transacción desde Railway se estima; se midió el viaje.*

**Objetivo:** comprobar cuatro supuestos antes de construir encima. Código descartable.
**Depende de:** `DEC-3`. **Referencia:** [ADR-003](adr/003-rol-propio-y-rls.md), [`SEGURIDAD.md`](SEGURIDAD.md) §8.
**Preguntas**
1. ¿Un rol propio entra por el pooler en modo transacción, con verificación de certificado?
2. ¿`set_config` local queda aislado entre dos clientes que comparten conexión? ¿Las funciones `security definer` ven las filas con RLS forzada?
3. ¿Qué cabecera de Railway trae la IP real y no se puede falsear? ¿Supabase Auth respeta `Sb-Forwarded-For`?
4. ¿Cuánto tarda una transacción desde Railway US East contra la base en `us-east-1`?

**Listo cuando:** cada pregunta tiene respuesta con la salida pegada en el ADR, y `CLIENT_IP_HEADER` está definida. Si algo falla, el ADR cambia antes de seguir.

### `[ ] SPK-2` · Entrega de correos · P0
**Depende de:** `DEC-3`, `DEC-6`.
**Objetivo:** que el código de 6 dígitos llegue a la bandeja de entrada.
**Listo cuando:** llega a Gmail y Outlook sin caer en spam, con la plantilla en español, y el límite de envíos de Supabase está ajustado al cupo del proveedor.

---

## Fase 1 — Fundaciones

### `[x] INF-1` · Monorepo · P0
*Cerrada el 2026-12-29. Playwright pasó a `UI-4`, la primera tarea con algo para recorrer.*

**Objetivo:** los tres paquetes compilan, se prueban y se levantan con un comando.
**Referencia:** [`ARQUITECTURA.md`](ARQUITECTURA.md) §2 y §3, [`TESTING.md`](TESTING.md) §6.
**Pasos:** workspaces de pnpm con `minimumReleaseAge: 20160` · TypeScript `strict` y `noUncheckedIndexedAccess` · Biome · Vitest · `pnpm capas` con la regla de [`ARQUITECTURA.md`](ARQUITECTURA.md) §4.
**Listo cuando:** `pnpm dev` levanta web y API · el gate pasa · un import prohibido puesto a propósito hace fallar `pnpm lint`.

### `[~] INF-2` · CI y seguridad del repositorio · P0
*2026-12-29: workflow, Dependabot y control del bundle en `main`. El CI ya corrió en GitHub, en verde. Faltan los ajustes del repositorio 👤.*

**Depende de:** `INF-1`.
**Pasos:** gate en cada PR · acciones fijadas por SHA y `permissions: contents: read` · Dependabot con espera de 14 días · `pnpm audit --prod` · control de tamaño del JavaScript · 👤 proteger `main` exigiendo «Gate» y «Dependencias», y activar el reporte privado de vulnerabilidades y las actualizaciones de seguridad de Dependabot. El escaneo de secretos y el bloqueo al subirlos ya estaban activos.
**Orden:** la protección de `main` va después de unir este PR, que es el que trae el workflow.
**Listo cuando:** un PR con un test roto no se puede unir.

### `[x] INF-3` · Migraciones y banco de pruebas · P0
*Cerrada el 2026-12-29.*

**Depende de:** `INF-1`, `SH-1`. **Referencia:** [`MODELO_DE_DATOS.md`](MODELO_DE_DATOS.md).
**Objetivo:** el esquema completo, con permisos y políticas, probado sobre PGlite.
**Pasos:** migraciones por tema, sin `reports` ni `moderation_log`, que van en `BE-13` · `createTestDb()` que las aplica como en producción · `withUser` · fábricas de datos.
**Listo cuando:** hay un test permitido y uno denegado por tabla y rol · `anon` y `authenticated` no leen nada · un test compara cada `check` con su lista en `@bas/shared` · todos los triggers de §4 probados.

### `[x] INF-4` · 👤 Configurar Supabase · P0
*Cerrada el 2026-12-31. Se sumó exigir conexión cifrada. Falta deshabilitar las claves antiguas en `dev`.*

**Depende de:** `INF-3`, `SPK-1`.
**Pasos:** apagar la Data API · migrar `dev` y `prod` · poner contraseña a `app_api` · crear el bucket privado · confirmar correo obligatorio, códigos de 6 dígitos y 15 minutos de validez · activar el reenvío de IP · deshabilitar las claves `anon` y `service_role` antiguas.
**Listo cuando:** la lista está repetida en los dos proyectos y `pnpm test:supabase` pasa contra `dev`.

### `[x] INF-5` · Esqueleto de la API · P0
*Cerrada el 2026-12-29.*

**Depende de:** `INF-1`, `SH-1`. **Referencia:** [`SEGURIDAD.md`](SEGURIDAD.md) §7, [`API.md`](API.md) §1 y §6.
**Pasos:** configuración validada al arrancar · cabeceras · control de `Origin` · errores con código y `requestId` · logs que tachan datos sensibles · `/api/health` · apagado ordenado.
**Listo cuando:** falta una variable y no arranca · un `POST` de otro origen da 403 · un error inesperado no filtra detalles · un test busca correo, celular, cookie y token en los logs y no los encuentra.

### `[~] INF-6` · Contenedor y primer despliegue · P0
*2026-12-31: el contenedor está listo y se prueba en CI. Falta cargar las variables y desplegar.*
**Depende de:** `INF-2`, `INF-4`, `INF-5`, `UI-1`. 👤 carga las variables en Railway.
**Pasos:** imagen en etapas, sin root y con base fijada por digest · la API sirve la SPA · control de salud · región US East fijada a mano, junto a la base: sola, Railway elige San Francisco ([ADR-011](adr/011-base-y-api-en-virginia.md)) · `CLIENT_IP_HEADER=x-real-ip`.
**Cuidado:** Node ejecuta el TypeScript de la API sin compilar, pero no el que está dentro de `node_modules`. La imagen copia `packages/` con sus enlaces; `pnpm deploy` no sirve acá.
**Listo cuando:** la dirección pública responde, con las cabeceras de §7 verificadas desde afuera.

### `[ ] INF-7` · Mantener la base despierta · P0
**Depende de:** `INF-6`. **Referencia:** [ADR-007](adr/007-mantener-la-base-despierta.md), [`OPERACIONES.md`](OPERACIONES.md) §4.
**Pasos:** `GET /api/keepalive` · tarea interna cada 8 horas · workflow `17 9,21 * * *` con ejecución manual.
**Listo cuando:** el workflow corrió solo una vez y `app.heartbeat` cambió · con la base caída termina en rojo · llamarlo 100 veces en un minuto escribe una sola.

### `[x] SH-1` · Catálogos, límites y errores · P0
*Cerrada el 2026-12-29. Los límites por IP y correo se definen en `BE-1`; los motivos de reporte, en `BE-13`.*

**Depende de:** `INF-1`. **Referencia:** [`FUNCIONAL.md`](FUNCIONAL.md) §5, [`API.md`](API.md) §6. **Cubre:** FUN-A11, A16.
**Listo cuando:** categorías, disciplinas, estados, manos, 24 provincias, límites, errores y nombre salen de `@bas/shared`, con código y etiqueta.

### `[x] SH-2` · ✍️ Celular argentino · P0
*Cerrada el 2026-12-29. La parte marcada para el autor la escribió Claude.*

**Depende de:** `SH-1`. **Cubre:** PUB-A10.
**Objetivo:** de lo que escribe la gente a `+549` y 10 dígitos.
**Tu parte:** `withoutMobilePrefix()`, que saca el 15 del medio cuando el código de área puede tener 2, 3 o 4 dígitos. Los tests ya están escritos. Sin código de área se rechaza, como dice la spec: una provincia tiene varios, y completarlo mal manda a los compradores al teléfono de otra persona.
**Listo cuando:** pasan los casos de [`TESTING.md`](TESTING.md) §4.

### `[x] SH-3` · Precios y fechas · P0
*Cerrada el 2026-12-29.*

**Depende de:** `SH-1`. **Cubre:** FUN-A12, A13.
**Listo cuando:** `$ 285.000` y `US$ 350` se leen y se escriben sin pérdida · «Ayer» es el ayer de Argentina a las 23:59 y a las 00:01.

### `[x] SH-4` · Mensajes de WhatsApp y direcciones · P0
*Cerrada el 2026-12-29.*

**Depende de:** `SH-1`.
**Listo cuando:** los tres mensajes de las specs 004 y 005 salen literales y bien codificados con comillas, `&`, emojis y saltos de línea · el slug de un título vacío o raro no rompe la ruta.

### `[x] SH-5` · Esquemas compartidos · P0
*Cerrada el 2026-12-29.*

**Depende de:** `SH-2`, `SH-3`. **Referencia:** [`API.md`](API.md).
**Listo cuando:** hay un esquema por entrada y salida · los campos desconocidos se rechazan · los caracteres invisibles se quitan · una salida pública no tiene un campo para el celular.

### `[x] UI-1` · Tokens y fuentes · P0
*Cerrada el 2026-12-29.*

**Depende de:** `INF-1`. **Referencia:** [`DISENO.md`](DISENO.md) §2 a §4.
**Listo cuando:** un test recalcula cada contraste de §3 desde `tokens.css` y falla si baja del mínimo · un color literal en un componente hace fallar el lint.

### `[x] UI-2` · Componentes base · P0
*Cerrada el 2026-12-29.*

**Depende de:** `UI-1`. **Referencia:** [`DISENO.md`](DISENO.md) §5. **Cubre:** FUN-A7, A9, A15, A17.
`Button`, `Field`, `Chip`, `Dialog`, `Toast` y los tres estados.
**Listo cuando:** se usan enteros con teclado y axe no encuentra nada.

### `[x] UI-3` · Diana y logo · P0
*Cerrada el 2026-12-29.*

**Depende de:** `UI-1`. **Referencia:** [`DISENO.md`](DISENO.md) §5.
**Listo cuando:** existen las cuatro variantes · ninguna depende solo del color · están el ícono de la pestaña y el de la pantalla de inicio.

### `[x] UI-4` · Navegación y cliente de la API · P0
*Cerrada el 2026-12-29.*

**Depende de:** `UI-2`, `UI-3`, `SH-5`. **Cubre:** FUN-A1 a A6, A8, A10, A14.
**Pasos:** además de lo visible, sumar Playwright con axe y `pnpm test:e2e`, en local y en CI.
**Listo cuando:** las rutas de la [spec 000](../specs/000-fundaciones/spec.md) existen con contenido provisorio · el destino de vuelta rechaza los casos de [`TESTING.md`](TESTING.md) §4 · a 320 px no hay scroll horizontal.

---

## Fase 2 — Cuenta

### `[x] BE-1` · Límites de uso · P0
*Cerrada el 2026-12-30. Hoy solo la búsqueda tiene endpoint. Los demás límites los aplica cada tarea: `BE-3`, `BE-5`, `BE-9` y `BE-13`.*

**Depende de:** `INF-5`, `SPK-1`. **Referencia:** [`SEGURIDAD.md`](SEGURIDAD.md) §8.
**Pasos:** además de los límites, sumar al log la IP con hash: hace falta para el incidente «juntan celulares» de [`OPERACIONES.md`](OPERACIONES.md) §8.
**Listo cuando:** los límites salen de `limits.ts` · una cabecera de IP inventada no los esquiva · la memoria que usan tiene un tope.

### `[x] BE-2` · Sesiones · P0
*Cerrada el 2026-12-29.*

**Depende de:** `INF-3`, `INF-5`. **Referencia:** [ADR-002](adr/002-sesion-propia.md). **Cubre:** CTA-A11, A16.
**Listo cuando:** la base solo guarda el hash · vence a los 30 días sin uso y a los 90 siempre · cerrar una la invalida en el siguiente pedido · los atributos de la cookie están probados.

### `[ ] BE-3` · Registro, verificación, ingreso y recuperación · P0
**Depende de:** `BE-1`, `BE-2`, `SH-5`, `SPK-2`. **Cubre:** CTA-A2 a A4, A6 a A10, A13, A14.
**A definir:** quién crea la fila de `profiles` al registrarse. Hoy `app_api` no puede. Candidatos: un trigger sobre `auth.users` o una función nueva.
**Listo cuando:** un correo nuevo y uno existente dan la misma respuesta y el mismo tiempo · cambiar la contraseña cierra las otras sesiones · la IP del usuario llega a Supabase · si falla el correo no queda una cuenta a medias.
**Revisión:** `security-reviewer`.

### `[ ] BE-4` · Tu cuenta · P0
**Depende de:** `BE-3`. **Cubre:** CTA-A15, A17.
**Listo cuando:** borrar la cuenta elimina publicaciones, fotos, celulares y sesiones, y deja las calificaciones dadas como «Usuario eliminado» · pide la contraseña y tiene límite de intentos.

### `[ ] FE-1` · Pantallas de acceso · P0
**Depende de:** `BE-3`, `UI-4`. **Cubre:** CTA-A1, A5, A12.
**Listo cuando:** se crea una cuenta desde un celular real · el código se completa desde la notificación · el gestor de contraseñas la guarda · se vuelve al destino.

### `[ ] FE-2` · Pantalla «Tu cuenta» · P0
**Depende de:** `BE-4`, `FE-1`. **Cubre:** CTA-A15, A17.
**Listo cuando:** se cambia el nombre, se cierra sesión y se borra la cuenta, con la consecuencia explicada antes.

---

## Fase 3 — Publicar

### `[ ] BE-5` · Fotos · P0
**Depende de:** `BE-2`, `INF-4`. **Referencia:** [ADR-004](adr/004-fotos-por-la-api.md), [`SEGURIDAD.md`](SEGURIDAD.md) §6.
**Pasos:** subir, procesar, guardar tres variantes, servir con caché, vaciar `storage_trash` y borrar las que quedaron sin publicar. La ruta de subida queda afuera del tope de cuerpo de `INF-5`. Esto último necesita una función nueva: el job no tiene usuario y RLS no le muestra fotos ajenas.
**Listo cuando:** pasan todos los casos de fotos de [`TESTING.md`](TESTING.md) §4 · una foto con GPS vuelve sin metadatos · la de una publicación borrada da 404 · la memoria no supera el límite del plan de Railway con cuatro subidas juntas.
**Revisión:** `security-reviewer`.

### `[ ] BE-6` · Alta de publicaciones · P0
**Depende de:** `BE-5`, `SH-5`. **Cubre:** PUB-A11, A19, A21.
**Listo cuando:** repetir el envío devuelve la misma publicación · no se pueden usar fotos de otra persona · los dos límites dan su mensaje · el celular solo entra en `listing_contacts`.

### `[ ] FE-3` · Cargador de fotos · P0
**Depende de:** `BE-5`, `UI-4`. **Cubre:** PUB-A2 a A5.
**Listo cuando:** funciona con cámara y galería en Android y iPhone · se reordena con teclado · si una falla, las demás siguen.

### `[ ] FE-4` · Formulario y «Publicada» · P0
**Depende de:** `BE-6`, `FE-3`. **Cubre:** PUB-A1, A6 a A9, A12 a A18, A20.
**Listo cuando:** se publica desde el celular con solo el paso 1 · recargar no pierde lo escrito · el borrador guardado no contiene el celular.

---

## Fase 4 — Explorar y contactar

### `[x] BE-7` · ✍️ Búsqueda y filtros · P0
*Cerrada el 2026-12-29.*

**Depende de:** `INF-3`, `SH-5`. **Referencia:** [`API.md`](API.md) §3, [ADR-010](adr/010-dos-monedas-sin-conversion.md). **Cubre:** EXP-A1, A2, A4, A5, A7 a A10, A15.
**Tu parte:** el umbral de parecido para tolerar errores de tipeo. Bajo trae ruido; alto no perdona nada. Vas a tener una tabla de búsquedas reales de arquería para decidir.
**Listo cuando:** no hay repetidos ni salteos publicando en el medio · con 1.000 publicaciones de prueba, `explain` muestra los índices en uso · un texto con `%` o `'` se busca tal cual.

### `[ ] BE-8` · Detalle, vista previa y sitemap · P0
**Depende de:** `BE-6`. **Cubre:** DET-A9, A12, FUN-A4.
**Listo cuando:** WhatsApp muestra foto, título y precio · un título con `"><script>` no rompe nada · la respuesta no contiene el celular · eliminada y oculta dan 404.

### `[ ] BE-9` · Contacto por WhatsApp · P0
**Depende de:** `BE-1`, `BE-6`, `SH-4`. **Referencia:** [ADR-006](adr/006-whatsapp-por-redireccion.md). **Cubre:** DET-A5 a A7.
**Listo cuando:** el chat se abre en Android, iPhone y escritorio · el pedido 21 en una hora se frena · el log no tiene el número · vendida vuelve a la publicación.
**Revisión:** `security-reviewer`.

### `[x] FE-5` · Explorar · P0
*Cerrada el 2026-12-29.*

**Depende de:** `BE-7`, `UI-4`. **Cubre:** EXP-A1, A3, A6, A12, A14 a A17.
**Listo cuando:** «Atrás» vuelve al mismo punto con los mismos filtros · una respuesta vieja no pisa a una nueva · las fotos no mueven la página al cargar.

### `[x] FE-6` · Filtros · P0
*Cerrada el 2026-12-29.*

**Depende de:** `FE-5`. **Cubre:** EXP-A8 a A11, A13.
**Listo cuando:** la cantidad del botón se actualiza al tocar · el aviso de la otra moneda cambia con un toque · se puede compartir la dirección filtrada.

### `[ ] FE-7` · Publicación · P0
**Depende de:** `BE-8`, `BE-9`, `UI-4`. **Cubre:** DET-A1 a A4, A8, A10, A11.
**Listo cuando:** la galería se usa con dedo y con teclado · el botón de WhatsApp siempre está a la vista y no tapa contenido · el dueño ve «Editar».

---

## Fase 5 — Vender y calificar

### `[ ] BE-10` · ✍️ Administrar publicaciones · P0
**Depende de:** `BE-6`. **Cubre:** MIS-A1, A5 a A9, A13.
**Tu parte:** `canTransition(estado, acción, tieneCalificación)`, la regla que decide qué se puede hacer desde cada estado. La base la vuelve a verificar.
**Listo cuando:** todas las combinaciones están probadas · marcar vendida dos veces crea una venta · todos los endpoints tienen su `describeOwnership`.

### `[ ] BE-11` · Links y calificaciones · P0
**Por decidir antes:** Railway anota la dirección completa de cada visita, y ahí va el link sin usar. O se acepta y se suma a los riesgos ([`SEGURIDAD.md`](SEGURIDAD.md) §9 y §11), o el token pasa a la parte de la dirección que el navegador no manda (`/calificar#…`), que cambia la spec 000.
**Depende de:** `BE-10`. **Referencia:** [ADR-005](adr/005-link-de-calificacion-firmado.md), [`SEGURIDAD.md`](SEGURIDAD.md) §5. **Cubre:** CAL-A1 a A3, A8, A11 a A15, MIS-A12.
**Listo cuando:** pasan todos los casos del link de [`TESTING.md`](TESTING.md) §4 · dos envíos simultáneos guardan una, contra Supabase real · reabrir y calificar a la vez no deja un estado inconsistente · el token no aparece en los logs.
**Revisión:** `security-reviewer`.

### `[ ] FE-8` · Mis ventas y edición · P0
**Depende de:** `BE-10`, `BE-11`, `FE-4`. **Cubre:** MIS-A1 a A4, A7, A9 a A13.
**Listo cuando:** vender y mandar el link toma tres toques · borrar y vender explican la consecuencia antes.

### `[ ] FE-9` · Calificar · P0
**Depende de:** `BE-11`, `FE-1`. **Cubre:** CAL-A4 a A7, A9 a A13.
**Listo cuando:** quien no tiene cuenta abre el link, la crea y termina calificando sin perderse · se puede puntuar solo con teclado o lector de pantalla · los cinco estados del link tienen su pantalla.

---

## Fase 6 — Perfil del vendedor

### `[ ] BE-12` · Perfil y reputación · P0
**Depende de:** `BE-11`. **Cubre:** CAL-A14, PER-A1, A2, A4, A5, A7, DET-A3.
**Listo cuando:** los números coinciden con [`FUNCIONAL.md`](FUNCIONAL.md) §7 en cada caso, incluidos venta anulada, vendida borrada y sin calificaciones · la respuesta no tiene correo ni celular.

### `[ ] FE-10` · Página del vendedor · P0
**Depende de:** `BE-12`, `FE-7`. **Cubre:** PER-A1 a A6.
**Listo cuando:** se llega desde la publicación · sin calificaciones no se lee como algo negativo.

---

## Fase 7 — Lanzamiento

### `[ ] BE-13` · Reportes y comando de moderación · P1
**Depende de:** `BE-8`, `DEC-5`. **Cubre:** MOD-A2 a A6.
**Pasos:** motivos de reporte en `@bas/shared` · migración de `reports` y `moderation_log` · endpoint · comando.
**Listo cuando:** `pnpm moderar` lista, oculta y restaura, con motivo obligatorio · un vendedor no puede sacarse la marca · se guarda el HMAC de la IP, no la IP.

### `[ ] FE-11` · Reportar y páginas legales · P1
**Depende de:** `BE-13`, `FE-7`. **Cubre:** MOD-A1, A3, A5, DET-A13.
**Listo cuando:** se reporta en dos toques · términos y privacidad tienen un borrador claro para `DEC-4`.

### `[ ] REL-1` · Recorridos completos y accesibilidad · P1
**Depende de:** `FE-10`, `FE-11`.
**Listo cuando:** los tres recorridos de [`FUNCIONAL.md`](FUNCIONAL.md) §4 pasan en Playwright, en celular y escritorio · axe sin errores · «Vender» y «Calificar» probados con un lector de pantalla real.

### `[ ] REL-2` · Rendimiento y capacidad · P1
**Depende de:** `FE-10`.
**Listo cuando:** se cumple el presupuesto de [`ARQUITECTURA.md`](ARQUITECTURA.md) §11 · 50 publicaciones reales confirman o corrigen la estimación de §10 · la consulta más lenta está identificada con 10.000 publicaciones de prueba.

### `[ ] REL-3` · Revisión de seguridad completa · P1
**Depende de:** `REL-1`. **Referencia:** [`SEGURIDAD.md`](SEGURIDAD.md) §10.
**Pasos:** `/security-review`, Aikido, `security-reviewer` sobre todo el código, y probar a mano las amenazas de §1 contra `dev`.
**Listo cuando:** la lista de §10 está completa, con la evidencia en la bitácora, y no queda ningún hallazgo alto o crítico.

### `[ ] REL-4` · 👤 Copias de seguridad · P1
**Depende de:** `INF-4`. **Referencia:** [`OPERACIONES.md`](OPERACIONES.md) §5.
**Listo cuando:** la copia semanal corre en un repositorio privado y **se restauró una vez** en un proyecto vacío.

### `[ ] REL-5` · 👤 Abrir al público · P1
**Depende de:** `REL-1` a `REL-4`, `DEC-2`, `DEC-4`, `DEC-6`.
**Pasos:** dominio en Railway · nombre definitivo · primero un grupo de 5 a 10 arqueros conocidos durante una semana · corregir · abrir.
**Listo cuando:** una venta real terminó en una calificación real.

---

## Después de la v1

| ID | Qué | Cuándo conviene |
|---|---|---|
| `BL-1` | Control antirrobots en el registro (Turnstile) | Al primer registro masivo. Afloja la política de contenido, por eso no va de entrada |
| `BL-2` | Preguntas públicas ([spec 009](../specs/009-preguntas/spec.md)) | Cuando los compradores repitan preguntas |
| `BL-3` | Quitar fotos extra de las vendidas de hace más de un año | Al llegar a 700 MB |
| `BL-4` | Favoritos y alertas de búsqueda | Con volumen de publicaciones |
| `BL-5` | Instalar como app | A pedido |
| `BL-6` | Tema oscuro | Los tokens ya lo permiten |
| `BL-7` | Ingreso con Google | Si el registro pierde mucha gente |

## Riesgos del plan

| Riesgo | Señal | Respuesta |
|---|---|---|
| Los correos caen en spam | `SPK-2` | Otro proveedor, antes de la fase 2 |
| Supabase se pausa igual | Workflow en rojo | Restaurar y evaluar el plan Pro |
| Se llena el espacio de fotos | 700 MB | `BL-3`, o bajar el tamaño de `full` |
| Pocas publicaciones al abrir | Semana de prueba | Cargar las primeras con los arqueros conocidos |
