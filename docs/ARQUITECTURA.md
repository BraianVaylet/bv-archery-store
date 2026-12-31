# Arquitectura

Cómo está armado el sistema y por qué. Las decisiones con alternativas descartadas están en [`adr/`](adr/README.md).

---

## 1. Vista general

```
 Navegador ──────────► Un contenedor Node (Railway)
 React SPA   HTTPS     ┌──────────────────────────────────────┐
             un solo   │ Hono                                 │
             origen    │  /            SPA + metadatos OG     │
                       │  /api/*       JSON, sesión, límites  │
                       │  /media/*     fotos, con caché       │
                       │  /p/:id/whatsapp   302 a wa.me       │
                       └───┬──────────────┬─────────────┬─────┘
                           │ SQL (pooler) │ Auth API    │ Storage API
                           ▼              ▼             ▼
                       ┌──────────────────────────────────────┐
                       │ Supabase (plan gratuito)             │
                       │  Postgres + RLS · Auth · bucket      │
                       │  privado · Data API apagada          │
                       └──────────────────────────────────────┘
                                          │ SMTP propio
                                          ▼
                                   Correo del usuario

 GitHub Actions ── 2 veces por día ──► /api/keepalive ──► Postgres
```

El navegador nunca habla con Supabase. Eso permite límites de uso, ocultar el celular, limpiar las fotos y dar una vista previa completa a WhatsApp ([ADR-001](adr/001-api-node-propia.md)).

## 2. Stack

El mismo de tus otros proyectos. Versiones con al menos 14 días publicadas al 2026-12-29; se fijan exactas en `INF-1`.

| Capa | Elección | Versión |
|---|---|---|
| Lenguaje | TypeScript `strict` | 7.0.2 |
| Runtime | Node | 24 LTS |
| Frontend | React + Vite | 19.3.1 · 8.4.4 |
| Rutas | React Router | 8.5.4 |
| Datos del servidor | TanStack Query | 5.108.7 |
| Estilos | Tailwind con tokens propios | 4.3.5 |
| Fuentes | Red Hat Display y Red Hat Text, servidas por la app | 5.3.1 |
| API | Hono + `@hono/node-server` | 5.0.3 · 2.1.13 |
| Validación | Zod, compartida | 4.6.7 |
| Base | `pg`, SQL a mano en repositorios | 8.23.1 |
| Auth y archivos | `@supabase/supabase-js`, solo en el servidor | 2.120.1 |
| Imágenes | `sharp` | 0.35.6 |
| Logs | `pino` | 10.4.0 |
| Tests | Vitest, PGlite, Testing Library, Playwright, axe | 5.1.2 · 0.6.3 · 1.66.0 · 4.14.1 |
| Lint y formato | Biome | 2.6.11 |
| Paquetes | pnpm con workspaces | 11.7.0 |

## 3. Estructura

```
packages/
  shared/   @bas/shared   Dominio puro. Sin I/O, reloj ni azar.
    src/catalog.ts        categorías, disciplinas, estados, manos, provincias
    src/limits.ts         todos los topes numéricos
    src/schemas/          Zod: lo que viaja entre cliente y servidor. Se importa de `@bas/shared/schemas`
    src/search.ts         lectura y escritura de una búsqueda en la dirección, sin Zod
    src/text.ts           limpieza y largo de textos
    src/phone.ts          normalización de celulares argentinos
    src/money.ts          formato y lectura de precios
    src/dates.ts          fechas relativas, en hora de Argentina
    src/paths.ts          mapa de pantallas y dirección de una publicación
    src/whatsapp.ts       armado de links y mensajes
    src/errors.ts         códigos de error
    src/brand.ts          nombre de la app, un solo lugar
  api/      @bas/api      Hono
    src/routes/           HTTP: valida con Zod, llama a un servicio, responde
    src/services/         casos de uso, transacciones, autorización
    src/repositories/     único lugar con SQL
    src/infra/            supabaseAuth, storage, images, clock, random
    src/middleware/       sesión, origen, límites, cabeceras, errores, logs
    src/jobs/             heartbeat y limpieza
    src/pages/            la web construida, HTML con metadatos OG, robots, sitemap
  web/      @bas/web      React
    src/routes.tsx        el mapa de pantallas de la spec 000
    src/api/              único lugar que llama a la API
    src/pages/  src/components/  src/hooks/  src/styles/tokens.css
supabase/migrations/      SQL versionado
e2e/                      Playwright
scripts/                  moderación, verificación de capas, colores y build
```

La API no se compila: Node ejecuta el TypeScript directamente. Por eso solo se usa sintaxis que se pueda borrar (sin `enum` ni `namespace`) y los imports llevan la extensión `.ts`. Lo controla `erasableSyntaxOnly`.

## 4. Capas

```
web ──► shared ◄── api: routes ──► services ──► repositories ──► Postgres
                                       └──────► infra ─────────► Auth, Storage
```

- `shared` no importa nada del proyecto.
- `routes` no ve SQL. `services` no ve HTTP. `repositories` no decide reglas de negocio.
- `infra` se usa a través de interfaces. Los tests las reemplazan por versiones en memoria.
- Las reglas completas están en `scripts/layers.ts`. `pnpm lint` falla si un import las rompe, y también si aparece en la API una carpeta sin regla.

## 5. Acceso a la base

Cada pedido con datos corre en una transacción que primero declara quién es:

```ts
await withUser(db, userId, async (tx) => { /* repositorios */ });
// begin; select set_config('app.user_id', $1, true); … ; commit;
```

El tercer parámetro `true` limita el valor a la transacción. Es obligatorio: con el pooler en modo transacción, la conexión siguiente es de otra persona.

El resto de la API solo conoce la interfaz `Database`. En producción la cumple `repositories/postgres.ts`, con el cliente `pg`; en los tests, PGlite.

La API se conecta con un rol propio, `app_api`, sin permiso para saltear RLS. Las políticas leen `app.uid()`. Si un servicio olvida filtrar por dueño, la base no devuelve la fila ([ADR-003](adr/003-rol-propio-y-rls.md)).

## 6. Sesión

Supabase Auth verifica correo y contraseña; la sesión es nuestra: un valor al azar en una cookie `HttpOnly`, guardado con hash en la base. Se puede cerrar al instante y el navegador nunca ve un token de Supabase ([ADR-002](adr/002-sesion-propia.md)).

`middleware/session.ts` es el único lugar que conoce la cookie. `readSession` deja a la persona en `c.get('user')` y `requireUser` corta con 401 si no hay.

## 7. Fotos

1. El navegador achica la foto para no gastar datos y la sube de a una.
2. La API revisa tipo real y dimensiones, la decodifica y la vuelve a codificar sin metadatos.
3. Guarda tres versiones en un bucket privado:

| Variante | Medida | Formato | Uso |
|---|---|---|---|
| `full` | hasta 1.600 px | WebP | Publicación |
| `thumb` | 480 px | WebP | Tarjetas y miniaturas |
| `og` | 1.200 × 630 | JPEG, solo la portada | Vista previa de WhatsApp |

4. `/media/:photoId/:variant` las sirve con caché larga y una copia en disco, para no consumir la transferencia de Supabase en cada visita ([ADR-004](adr/004-fotos-por-la-api.md)).

Las fotos borradas se encolan en `app.storage_trash` con un trigger y las elimina un job. Así no quedan archivos huérfanos si falla el borrado.

## 8. Búsqueda

- Columna `tsvector` generada, en español y sin acentos, con más peso para título, marca y modelo.
- Tienen que estar todas las palabras, en cualquier campo. Una que nadie escribió así se busca por parecido en título y marca, con trigramas. Así «arco» no trae «marco» y «shibuia» trae «Shibuya».
- El texto se busca en `app.search_listings`, que devuelve solo identificadores. Los filtros y el orden quedan en el repositorio, con RLS ([`MODELO_DE_DATOS.md`](MODELO_DE_DATOS.md) §3).
- Paginado por cursor, no por número de página: con publicaciones nuevas entrando, el número repite y saltea. El cursor guarda la fecha con microsegundos: con los milisegundos de JavaScript se saltearían dos publicaciones del mismo instante.

## 9. Vista previa al compartir

`GET /p/:shortId` devuelve el mismo `index.html` de la SPA con `<title>`, `og:title`, `og:description` y `og:image` de esa publicación. Todo valor se escapa antes de insertarse. El resto de la página la dibuja React.

## 10. Límites del plan gratuito

| Recurso | Límite | Qué hacemos |
|---|---|---|
| Base | 500 MB | Alcanza de sobra: las fotos no van en la base |
| Archivos | 1 GB | Unas 800 publicaciones con 4 fotos, **estimado** con 285 KB por foto y 120 KB de portada. Se mide en `REL-2` |
| Transferencia | 5 GB + 5 GB en caché | Copia en disco y caché del navegador |
| Pausa | Con poca actividad en 7 días | [`OPERACIONES.md`](OPERACIONES.md) §4 |
| Copias de seguridad | No incluye | [`OPERACIONES.md`](OPERACIONES.md) §5 |
| Correo incorporado | 2 por hora y solo a miembros del equipo | SMTP propio, obligatorio |

Fuentes: [precios](https://supabase.com/pricing), [pausa](https://supabase.com/docs/guides/platform/free-project-pausing), [correo](https://supabase.com/docs/guides/auth/auth-smtp), consultadas el 2026-12-29.

## 11. Presupuesto de rendimiento

En un celular de gama media con 4G: LCP menor a 2,5 s, INP menor a 200 ms, CLS menor a 0,1. JavaScript inicial de hasta 130 KB comprimido; «Vender», «Mis ventas» y «Cuenta» se cargan aparte. El CI falla si se pasa.
