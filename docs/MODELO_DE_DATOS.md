# Modelo de datos

El SQL está en [`supabase/migrations/`](../supabase/migrations/) y es lo que manda. Este documento explica el porqué.

---

## 1. Relaciones

```
auth.users 1──1 profiles 1──n listings 1──1 listing_contacts
                    │            ├──n listing_photos ──(al borrar)──► storage_trash
                    │            ├──n reports
                    │            └──n sales 1──0..1 ratings
                    ├──n sessions                        ▲
                    └──n ratings (como comprador) ───────┘
```

Todo vive en el esquema `app`, que no se expone. `public` queda vacío.

## 2. Tablas

| Tabla | Guarda | Para tener en cuenta |
|---|---|---|
| `profiles` | Nombre y aceptación de los términos | El correo vive en `auth.users` |
| `sessions` | SHA-256 de la cookie, último uso y vencimiento | Nunca el valor que sirve para ingresar |
| `listings` | La publicación | `brand_key` y `search` se calculan solas. `hidden_at` es de moderación |
| `listing_contacts` | El celular | Aparte, para que un `select` de publicaciones no lo traiga |
| `listing_photos` | Medidas y clave del archivo | Sin `listing_id`: subida y sin publicar |
| `sales` | Cada venta, con el título de ese momento | Volver a publicar la anula con `voided_at`, no la borra |
| `ratings` | Puntaje y comentario | Una por venta. `rater_id` queda nulo si esa persona borra su cuenta |
| `storage_trash` | Archivos por borrar de Storage | La llena un trigger |
| `heartbeat` | Una sola fila | Mantiene despierta la base ([ADR-007](adr/007-mantener-la-base-despierta.md)) |

Las listas y los topes de los `check` repiten los de `@bas/shared`. Un test los compara.

Falta crear, en `BE-13`:

```sql
create table app.reports (
  id           uuid primary key default gen_random_uuid(),
  listing_id   uuid not null references app.listings (id) on delete cascade,
  reason       text not null check (reason in ('scam','off_topic','offensive','personal_data','other')),
  detail       text check (char_length(detail) <= 300),
  reporter_key bytea not null,                    -- HMAC de la IP, nunca la IP
  created_at   timestamptz not null default now(),
  resolved_at  timestamptz,
  unique (listing_id, reporter_key)
);

create table app.moderation_log (
  id uuid primary key default gen_random_uuid(),
  action text not null, target_id uuid not null, reason text not null,
  created_at timestamptz not null default now()
);
```

### Funciones de apoyo

- `app.uid()`: quién pide. Lee el valor que declara `withUser`.
- `app.fold(texto)`: minúsculas y sin acentos. Fija el diccionario de `unaccent` para poder usarse en columnas generadas.
- `app.fail(código)`: levanta un error de negocio con SQLSTATE `BAS01` y un código de [`API.md`](API.md) §6 como mensaje. La API lo traduce sin interpretar textos.

### Índices

| Índice | Para |
|---|---|
| `listings (published_at desc, id desc) where status = 'active' and hidden_at is null` | Lista por defecto |
| `listings (price_currency, price_amount, id) where` ídem | Orden y rango de precio |
| `listings using gin (search)` y `gin (disciplines)` | Búsqueda y disciplina |
| `listings using gin (app.fold(title) gin_trgm_ops)`, `gin (brand_key gin_trgm_ops)` | Errores de tipeo |
| `listings (seller_id, status)`, `sales (seller_id)`, `ratings (seller_id, created_at desc)` | Mis ventas y perfil |
| `sessions (user_id)`, `listing_photos (created_at) where listing_id is null` | Cierre de sesiones y limpieza |

Un test con 1.000 publicaciones comprueba que se usan los de la lista, los precios y la búsqueda. Los de errores de tipeo entran con más filas: hasta ahí, leer la tabla entera es más rápido.

**RLS deja afuera a los índices de texto y de listas.** Postgres solo adelanta una condición a la política si su operador promete no revelar lo que ve (`leakproof`), y `@@`, `<%` y `&&` no lo prometen. Por eso la búsqueda va en una función y el de `disciplines` hoy no se usa.

## 3. Permisos

El rol `app_api` no es dueño de las tablas, no puede saltear RLS y tiene solo estos permisos. `anon` y `authenticated` no tienen ninguno. Todas las tablas llevan `enable` y `force row level security`.

| Tabla | `app_api` puede | Política |
|---|---|---|
| `profiles` | leer, cambiar `display_name` | Leer: todos. Cambiar: `id = app.uid()` |
| `sessions` | nada directo | Solo por función |
| `listings` | leer, insertar, actualizar columnas de contenido y `status` | Leer: visible o propia. Escribir: propia |
| `listing_contacts` | leer, insertar, actualizar, borrar | Solo el dueño de la publicación |
| `listing_photos` | leer, insertar, asignar publicación y lugar, borrar | Leer: propia o de una publicación visible. Escribir: propia, y solo en una publicación propia |
| `sales` | leer, insertar, llenar `voided_at` | Solo el vendedor, y de una publicación ya marcada vendida |
| `ratings` | leer | Todos. Se insertan solo por función |
| `reports` | insertar | Sin lectura |
| `heartbeat` | leer, actualizar | Fila única |
| `moderation_log` | nada | Solo el rol de moderación |
| `storage_trash` | leer, borrar | La usa el job |

«Visible» es `status in ('active','sold') and hidden_at is null`.

**Trampa conocida:** al marcar `status = 'deleted'`, Postgres exige que la fila nueva también cumpla la política de lectura. Por eso el dueño puede leer sus eliminadas y es el repositorio el que las filtra.

`hidden_at` no está en los permisos de escritura de `app_api`: ni un error en la API permite que un vendedor se quite la marca de moderación.

### Funciones con permisos elevados

Son `security definer`, con ejecución revocada a `public`. **Toda función de `app`, elevada o no, lleva `set search_path = pg_catalog, pg_temp`.** Con la ruta vacía, Postgres busca los tipos primero en `pg_temp`, donde cualquiera puede crear: un `uuid` falso haría correr código ajeno como el dueño de las tablas. Son las únicas puertas a datos que RLS oculta. Con `force row level security` solo funcionan si su dueño puede saltear RLS; el rol `postgres` de Supabase puede ([comprobado](adr/003-rol-propio-y-rls.md)).

| Función | Devuelve | Controla |
|---|---|---|
| `session_create`, `session_resolve`, `session_revoke`, `session_revoke_all` | Usuario de una sesión, con su correo | 30 días sin uso, 90 en total |
| `contact_for(short_id)` | Celular, nombre y título | Publicación activa y no oculta |
| `search_listings(words, similarity)` | Identificadores | Solo publicaciones a la venta. El resto de los datos se lee aparte, con RLS |
| `seller_stats(seller_id)` | Promedio, cantidad por puntaje, ventas, publicaciones | Nada privado |
| `rating_link_info(sale_id)` | Vendedor, artículo y estado del link | No devuelve datos de la publicación. Si se cumplen varios estados, gana el primero: usado, vencido, propio |
| `submit_rating(sale_id, score, comment)` | La calificación creada | Todo lo de §4 |

## 4. Reglas que cuida la base

| Regla | Mecanismo |
|---|---|
| Una sola venta vigente por publicación | Índice único parcial `sales_one_live` |
| Una calificación por venta | `unique (sale_id)` |
| El vendedor no se califica | `submit_rating` y `check` en `ratings` |
| Link vencido o anulado | `submit_rating`: `voided_at is null` y `sold_at > now() - 90 días` |
| Calificar y reabrir al mismo tiempo | Ambas toman `for update` sobre la venta |
| No reabrir una venta calificada | Trigger sobre `sales.voided_at` |
| Transiciones válidas de estado | Trigger: `active→sold`, `sold→active`, `active→deleted`, `sold→deleted` |
| Vendida u oculta no se edita | Mismo trigger. Una oculta solo se puede eliminar |
| Vendida si y solo si hay una venta vigente | Trigger diferido al confirmar. Un repositorio que olvide una de las dos partes falla |
| De 1 a 4 fotos | Máximo por `position`; mínimo en el mismo trigger diferido, salvo en eliminadas |
| Una foto en una sola publicación | `listing_id` se asigna una vez; el segundo intento no afecta filas. Es lo que evita publicaciones dobles |
| Eliminar borra el celular y las fotos | Trigger al pasar a `deleted` |

## 5. Qué pasa al borrar

| Acción | Se borra | Queda |
|---|---|---|
| Borrar publicación | Fotos, celular, descripción (se vacía) | Fila `deleted`, venta y calificación si existían |
| Borrar cuenta | Todo lo propio, en cascada desde `auth.users` | Calificaciones dadas, con `rater_id` nulo |
| Volver a publicar | Nada | Venta con `voided_at` |

`description` tiene mínimo de 10 caracteres: al eliminar se reemplaza por `[eliminada]`. Todo esto lo hace la base, no la API.

## 6. Migraciones

- `supabase/migrations/AAAAMMDDHHMMSS_nombre.sql`, solo hacia adelante. Una migración aplicada no se edita.
- Cambios que rompen van en dos pasos: primero agregar, desplegar, después quitar.
- Los tests aplican las mismas migraciones sobre PGlite, con un esquema `auth` mínimo de reemplazo.
- La contraseña de `app_api` no va en la migración: se define con `pnpm clave-base` en cada proyecto ([`OPERACIONES.md`](OPERACIONES.md) §9).
- El bucket `photos` también se crea con una migración. Es privado y no tiene políticas: solo entra la API.
