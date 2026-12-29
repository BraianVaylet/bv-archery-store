# Modelo de datos

Diseño de la base. El SQL de acá es la referencia para escribir las migraciones (`INF-3`); una vez que existan, mandan las migraciones y este documento explica el porqué.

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

```sql
create table app.profiles (
  id                uuid primary key references auth.users (id) on delete cascade,
  display_name      text not null check (char_length(display_name) between 2 and 40),
  terms_version     text not null,
  terms_accepted_at timestamptz not null,
  created_at        timestamptz not null default now()
);

create table app.sessions (
  id_hash      bytea primary key,                 -- SHA-256 del valor de la cookie
  user_id      uuid not null references app.profiles (id) on delete cascade,
  created_at   timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  expires_at   timestamptz not null
);

create table app.listings (
  id             uuid primary key default gen_random_uuid(),
  short_id       text not null unique check (short_id ~ '^[A-Za-z0-9]{10}$'),
  seller_id      uuid not null references app.profiles (id) on delete cascade,
  title          text not null check (char_length(title) between 5 and 60),
  description    text not null check (char_length(description) between 10 and 2000),
  price_amount   integer not null check (price_amount between 1 and 999999999),
  price_currency text not null check (price_currency in ('ARS', 'USD')),
  province       text not null check (province ~ '^[A-HJ-NP-Z]$'),   -- letra ISO 3166-2:AR
  city           text not null check (char_length(city) between 2 and 60),
  category       text check (category in ('bows','arrows','sights','scopes','stabilizers','releases',
                   'rests','bags','compound_accessories','bow_accessories','archer_accessories',
                   'weights','other')),
  disciplines    text[] not null default '{}' check (disciplines <@ array[
                   'compound_open','compound_hunter','barebow','recurve','traditional','longbow']),
  condition      text check (condition in ('new','like_new','used')),
  hand           text check (hand in ('right','left','both')),
  brand          text check (char_length(brand) between 1 and 40),
  brand_key      text generated always as (app.fold(brand)) stored,
  model          text check (char_length(model) between 1 and 60),
  year           smallint check (year between 1950 and 2100),
  extras         jsonb not null default '[]'
                   check (jsonb_typeof(extras) = 'array' and jsonb_array_length(extras) <= 6),
  status         text not null default 'active' check (status in ('active','sold','deleted')),
  hidden_at      timestamptz,                     -- solo moderación
  search         tsvector generated always as (
                   setweight(to_tsvector('spanish', app.fold(title)), 'A') ||
                   setweight(to_tsvector('spanish', app.fold(coalesce(brand,'') || ' ' || coalesce(model,''))), 'A') ||
                   setweight(to_tsvector('spanish', app.fold(city)), 'B') ||
                   setweight(to_tsvector('spanish', app.fold(description)), 'C')) stored,
  published_at   timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create table app.listing_contacts (
  listing_id uuid primary key references app.listings (id) on delete cascade,
  phone_e164 text not null check (phone_e164 ~ '^\+549[0-9]{10}$')
);

create table app.listing_photos (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references app.profiles (id) on delete cascade,
  listing_id  uuid references app.listings (id) on delete cascade,  -- null: subida sin publicar
  position    smallint check (position between 0 and 3),
  storage_key text not null unique,
  width       integer not null,
  height      integer not null,
  bytes       integer not null,
  created_at  timestamptz not null default now(),
  unique (listing_id, position) deferrable initially deferred,
  check ((listing_id is null) = (position is null))
);

create table app.sales (
  id             uuid primary key default gen_random_uuid(),
  listing_id     uuid not null references app.listings (id) on delete cascade,
  seller_id      uuid not null references app.profiles (id) on delete cascade,
  title_snapshot text not null,
  sold_at        timestamptz not null default now(),
  voided_at      timestamptz                      -- se llena al volver a publicar
);
create unique index sales_one_live on app.sales (listing_id) where voided_at is null;

create table app.ratings (
  id                uuid primary key default gen_random_uuid(),
  sale_id           uuid not null unique references app.sales (id) on delete cascade,
  seller_id         uuid not null references app.profiles (id) on delete cascade,
  rater_id          uuid references app.profiles (id) on delete set null,
  score             smallint not null check (score between 1 and 5),
  comment           text check (char_length(comment) between 1 and 500),
  comment_hidden_at timestamptz,
  created_at        timestamptz not null default now(),
  check (rater_id is distinct from seller_id)
);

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

create table app.storage_trash (
  storage_key text primary key, created_at timestamptz not null default now()
);

create table app.heartbeat (
  id smallint primary key check (id = 1), beat_at timestamptz not null, source text not null
);
```

### Funciones de apoyo

```sql
-- Minúsculas y sin acentos. `unaccent` es STABLE porque su diccionario podría cambiar;
-- se fija el diccionario para poder usarla en columnas generadas.
create function app.fold(value text) returns text
language sql immutable parallel safe set search_path = ''
as $$ select lower(extensions.unaccent('extensions.unaccent'::regdictionary, value)) $$;

create function app.uid() returns uuid
language sql stable set search_path = ''
as $$ select nullif(current_setting('app.user_id', true), '')::uuid $$;
```

### Índices

| Índice | Para |
|---|---|
| `listings (published_at desc, id desc) where status = 'active' and hidden_at is null` | Lista por defecto |
| `listings (price_currency, price_amount, id) where` ídem | Orden y rango de precio |
| `listings using gin (search)` y `gin (disciplines)` | Búsqueda y disciplina |
| `listings using gin (app.fold(title) gin_trgm_ops)`, `gin (brand_key gin_trgm_ops)` | Errores de tipeo |
| `listings (seller_id, status)`, `sales (seller_id)`, `ratings (seller_id, created_at desc)` | Mis ventas y perfil |
| `sessions (user_id)`, `listing_photos (created_at) where listing_id is null` | Cierre de sesiones y limpieza |

Con pocos cientos de filas Postgres va a ignorar varios. Se confirman con `explain` y datos de prueba en `BE-7`.

## 3. Permisos

El rol `app_api` no es dueño de las tablas, no puede saltear RLS y tiene solo estos permisos. `anon` y `authenticated` no tienen ninguno. Todas las tablas llevan `enable` y `force row level security`.

| Tabla | `app_api` puede | Política |
|---|---|---|
| `profiles` | leer, cambiar `display_name` | Leer: todos. Cambiar: `id = app.uid()` |
| `sessions` | nada directo | Solo por función |
| `listings` | leer, insertar, actualizar columnas de contenido y `status` | Leer: visible o propia. Escribir: propia |
| `listing_contacts` | leer, insertar, actualizar, borrar | Solo el dueño de la publicación |
| `listing_photos` | todo | Leer: propia o de una publicación visible. Escribir: propia |
| `sales` | leer, insertar, llenar `voided_at` | Solo el vendedor |
| `ratings` | leer | Todos. Se insertan solo por función |
| `reports` | insertar | Sin lectura |
| `heartbeat` | leer, actualizar | Fila única |
| `moderation_log` | nada | Solo el rol de moderación |
| `storage_trash` | leer, borrar | La usa el job |

«Visible» es `status in ('active','sold') and hidden_at is null`.

**Trampa conocida:** al marcar `status = 'deleted'`, Postgres exige que la fila nueva también cumpla la política de lectura. Por eso el dueño puede leer sus eliminadas y es el repositorio el que las filtra.

`hidden_at` no está en los permisos de escritura de `app_api`: ni un error en la API permite que un vendedor se quite la marca de moderación.

### Funciones con permisos elevados

Son `security definer`, con `set search_path = ''` y ejecución revocada a `public`. Son las únicas puertas a datos que RLS oculta. Con `force row level security` solo funcionan si su dueño puede saltear RLS; `SPK-1` lo confirma con el rol `postgres` de Supabase.

| Función | Devuelve | Controla |
|---|---|---|
| `session_create`, `session_resolve`, `session_revoke`, `session_revoke_all` | Usuario de una sesión | Vencimiento |
| `contact_for(short_id)` | Celular, nombre y título | Publicación activa y no oculta |
| `seller_stats(seller_id)` | Promedio, cantidad por puntaje, ventas, publicaciones | Nada privado |
| `rating_link_info(sale_id)` | Vendedor, artículo y estado del link | No devuelve datos de la publicación |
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
| Vendida u oculta no se edita | Mismo trigger |
| De 1 a 4 fotos | Máximo por `position`; mínimo por trigger diferido al confirmar, salvo en eliminadas |
| Una foto en una sola publicación | `listing_id` se asigna una vez; el segundo intento no afecta filas. Es lo que evita publicaciones dobles |

## 5. Qué pasa al borrar

| Acción | Se borra | Queda |
|---|---|---|
| Borrar publicación | Fotos, celular, descripción (se vacía) | Fila `deleted`, venta y calificación si existían |
| Borrar cuenta | Todo lo propio, en cascada desde `auth.users` | Calificaciones dadas, con `rater_id` nulo |
| Volver a publicar | Nada | Venta con `voided_at` |

`description` tiene mínimo de 10 caracteres: al eliminar se reemplaza por `[eliminada]`.

## 6. Migraciones

- `supabase/migrations/AAAAMMDDHHMMSS_nombre.sql`, solo hacia adelante. Una migración aplicada no se edita.
- Cambios que rompen van en dos pasos: primero agregar, desplegar, después quitar.
- Los tests aplican las mismas migraciones sobre PGlite, con un esquema `auth` mínimo de reemplazo.
- La contraseña de `app_api` no va en la migración: se define a mano al crear el proyecto (`INF-4`).
