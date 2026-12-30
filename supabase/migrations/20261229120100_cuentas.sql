-- Perfiles y sesiones.

create table app.profiles (
  id                uuid primary key references auth.users (id) on delete cascade,
  display_name      text not null check (char_length(display_name) between 2 and 40),
  terms_version     text not null,
  terms_accepted_at timestamptz not null,
  created_at        timestamptz not null default now()
);
alter table app.profiles enable row level security;
alter table app.profiles force row level security;
grant select (id, display_name, created_at), update (display_name) on app.profiles to app_api;
create policy read_all on app.profiles for select to app_api using (true);
create policy update_own on app.profiles for update to app_api using (id = (select app.uid()));

create table app.sessions (
  id_hash      bytea primary key,                 -- SHA-256 del valor de la cookie
  user_id      uuid not null references app.profiles (id) on delete cascade,
  created_at   timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  expires_at   timestamptz not null
);
create index on app.sessions (user_id);
-- Sin permisos ni políticas: solo se llega por las funciones de abajo.
alter table app.sessions enable row level security;
alter table app.sessions force row level security;

create function app.session_create(p_id_hash bytea, p_user_id uuid) returns void
language sql security definer set search_path = pg_catalog, pg_temp
as $$
  insert into app.sessions (id_hash, user_id, expires_at)
  values (p_id_hash, p_user_id, now() + interval '90 days')
$$;

-- El último uso se anota como mucho una vez por hora: evita una escritura en cada pedido.
create function app.session_resolve(p_id_hash bytea)
returns table (user_id uuid, display_name text, email text)
language sql security definer set search_path = pg_catalog, pg_temp
as $$
  update app.sessions s set last_seen_at = now()
  where s.id_hash = p_id_hash and s.expires_at > now()
    and s.last_seen_at > now() - interval '30 days'
    and s.last_seen_at < now() - interval '1 hour';

  select p.id, p.display_name, u.email::text
  from app.sessions s
  join app.profiles p on p.id = s.user_id
  join auth.users u on u.id = p.id
  where s.id_hash = p_id_hash and s.expires_at > now()
    and s.last_seen_at > now() - interval '30 days';
$$;

create function app.session_revoke(p_id_hash bytea) returns void
language sql security definer set search_path = pg_catalog, pg_temp
as $$ delete from app.sessions where id_hash = p_id_hash $$;

create function app.session_revoke_all(p_user_id uuid) returns void
language sql security definer set search_path = pg_catalog, pg_temp
as $$ delete from app.sessions where user_id = p_user_id $$;

revoke all on all functions in schema app from public;
grant execute on function
  app.session_create(bytea, uuid), app.session_resolve(bytea),
  app.session_revoke(bytea), app.session_revoke_all(uuid)
to app_api;
