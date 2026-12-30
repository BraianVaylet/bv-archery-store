-- Esquema propio, extensiones y rol de la API. Ver docs/MODELO_DE_DATOS.md.

create extension if not exists unaccent with schema extensions;
create extension if not exists pg_trgm with schema extensions;

create schema app;

-- Entra solo con sus permisos: no es dueño de nada y no puede saltear RLS.
-- Sin contraseña no se puede conectar; se le pone a mano en cada proyecto (INF-4).
create role app_api login;
grant usage on schema app, extensions to app_api;

-- Minúsculas y sin acentos. `unaccent` es STABLE porque su diccionario podría cambiar;
-- se fija el diccionario para poder usarla en columnas generadas.
create function app.fold(value text) returns text
language sql immutable parallel safe set search_path = pg_catalog, pg_temp
as $$ select lower(extensions.unaccent('extensions.unaccent'::regdictionary, value)) $$;

-- Quién pide. Lo declara `withUser` y dura una transacción.
create function app.uid() returns uuid
language sql stable set search_path = pg_catalog, pg_temp
as $$ select nullif(current_setting('app.user_id', true), '')::uuid $$;

-- Los errores de negocio salen con SQLSTATE `BAS01` y el código de docs/API.md §6 como mensaje.
create function app.fail(code text) returns void
language plpgsql set search_path = pg_catalog, pg_temp
as $$ begin raise exception using errcode = 'BAS01', message = code; end $$;

revoke all on all functions in schema app from public;
grant execute on function app.fold(text), app.uid(), app.fail(text) to app_api;
