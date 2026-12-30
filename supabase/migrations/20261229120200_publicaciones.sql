-- Publicaciones, celulares y fotos. Las listas y los topes se comparan con @bas/shared en un test.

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
  category       text check (category in ('bows', 'arrows', 'sights', 'scopes', 'stabilizers',
                   'releases', 'rests', 'bags', 'compound_accessories', 'bow_accessories',
                   'archer_accessories', 'weights', 'other')),
  disciplines    text[] not null default '{}' check (disciplines <@ array[
                   'compound_open', 'compound_hunter', 'barebow', 'recurve', 'traditional',
                   'longbow']),
  condition      text check (condition in ('new', 'like_new', 'used')),
  hand           text check (hand in ('right', 'left', 'both')),
  brand          text check (char_length(brand) between 1 and 40),
  brand_key      text generated always as (app.fold(brand)) stored,
  model          text check (char_length(model) between 1 and 60),
  year           smallint check (year between 1950 and 2100),
  extras         jsonb not null default '[]'
                   check (jsonb_typeof(extras) = 'array' and jsonb_array_length(extras) <= 6),
  status         text not null default 'active' check (status in ('active', 'sold', 'deleted')),
  hidden_at      timestamptz,                     -- solo moderación
  search         tsvector generated always as (
                   setweight(to_tsvector('spanish', app.fold(title)), 'A') ||
                   setweight(to_tsvector('spanish', app.fold(coalesce(brand, '') || ' ' || coalesce(model, ''))), 'A') ||
                   setweight(to_tsvector('spanish', app.fold(city)), 'B') ||
                   setweight(to_tsvector('spanish', app.fold(description)), 'C')) stored,
  published_at   timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index on app.listings (published_at desc, id desc) where status = 'active' and hidden_at is null;
create index on app.listings (price_currency, price_amount, id) where status = 'active' and hidden_at is null;
create index on app.listings (seller_id, status);
create index on app.listings using gin (search);
create index on app.listings using gin (disciplines);
create index on app.listings using gin (app.fold(title) extensions.gin_trgm_ops);
create index on app.listings using gin (brand_key extensions.gin_trgm_ops);

create table app.listing_contacts (
  listing_id uuid primary key references app.listings (id) on delete cascade,
  phone_e164 text not null check (phone_e164 ~ '^\+549[0-9]{10}$')
);

create table app.listing_photos (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references app.profiles (id) on delete cascade,
  listing_id  uuid references app.listings (id) on delete cascade,  -- nulo: subida sin publicar
  position    smallint check (position between 0 and 3),
  storage_key text not null unique,
  width       integer not null,
  height      integer not null,
  bytes       integer not null,
  created_at  timestamptz not null default now(),
  unique (listing_id, position) deferrable initially deferred,
  check ((listing_id is null) = (position is null))
);
create index on app.listing_photos (owner_id);
create index on app.listing_photos (created_at) where listing_id is null;

-- Archivos por borrar de Storage. La vacía un job.
create table app.storage_trash (
  storage_key text primary key,
  created_at  timestamptz not null default now()
);

-- Permisos

alter table app.listings enable row level security;
alter table app.listings force row level security;
alter table app.listing_contacts enable row level security;
alter table app.listing_contacts force row level security;
alter table app.listing_photos enable row level security;
alter table app.listing_photos force row level security;
alter table app.storage_trash enable row level security;
alter table app.storage_trash force row level security;

grant select,
  insert (short_id, seller_id, title, description, price_amount, price_currency, province, city,
          category, disciplines, condition, hand, brand, model, year, extras),
  update (title, description, price_amount, price_currency, province, city, category, disciplines,
          condition, hand, brand, model, year, extras, status)
on app.listings to app_api;
create policy read_visible_or_own on app.listings for select to app_api
  using ((status in ('active', 'sold') and hidden_at is null) or seller_id = (select app.uid()));
create policy insert_own on app.listings for insert to app_api
  with check (seller_id = (select app.uid()));
create policy update_own on app.listings for update to app_api
  using (seller_id = (select app.uid()));

grant select, insert, update, delete on app.listing_contacts to app_api;
create policy own on app.listing_contacts for all to app_api
  using (exists (select 1 from app.listings l
                 where l.id = listing_id and l.seller_id = (select app.uid())));

grant select, delete,
  insert (id, owner_id, storage_key, width, height, bytes),
  update (listing_id, position)
on app.listing_photos to app_api;
create policy read_visible_or_own on app.listing_photos for select to app_api
  using (owner_id = (select app.uid())
         or exists (select 1 from app.listings l
                    where l.id = listing_id and l.status in ('active', 'sold') and l.hidden_at is null));
create policy insert_own on app.listing_photos for insert to app_api
  with check (owner_id = (select app.uid()));
create policy update_own on app.listing_photos for update to app_api
  using (owner_id = (select app.uid()))
  with check (owner_id = (select app.uid())
              and exists (select 1 from app.listings l
                          where l.id = listing_id and l.seller_id = (select app.uid())));
create policy delete_own on app.listing_photos for delete to app_api
  using (owner_id = (select app.uid()));

grant select, delete on app.storage_trash to app_api;
create policy read_all on app.storage_trash for select to app_api using (true);
create policy delete_all on app.storage_trash for delete to app_api using (true);

-- Reglas

create function app.guard_listing() returns trigger
language plpgsql set search_path = pg_catalog, pg_temp
as $$
begin
  if new.status <> old.status then
    if (old.status, new.status) not in
         (('active', 'sold'), ('sold', 'active'), ('active', 'deleted'), ('sold', 'deleted'))
       or (old.hidden_at is not null and new.status <> 'deleted') then
      perform app.fail('INVALID_TRANSITION');
    end if;
    if new.status = 'deleted' then
      new.description := '[eliminada]';
    end if;
  elsif new.hidden_at is not distinct from old.hidden_at
        and (old.status <> 'active' or old.hidden_at is not null) then
    perform app.fail('INVALID_TRANSITION');  -- una vendida, oculta o eliminada no se edita
  end if;
  new.updated_at := clock_timestamp();
  return new;
end $$;
create trigger guard before update on app.listings
  for each row execute function app.guard_listing();

-- Al eliminar se van el celular y las fotos; los archivos quedan en la cola.
create function app.clean_deleted_listing() returns trigger
language plpgsql security definer set search_path = pg_catalog, pg_temp
as $$
begin
  delete from app.listing_contacts where listing_id = new.id;
  delete from app.listing_photos where listing_id = new.id;
  return null;
end $$;
create trigger clean after update of status on app.listings
  for each row when (new.status = 'deleted') execute function app.clean_deleted_listing();

create function app.guard_photo() returns trigger
language plpgsql set search_path = pg_catalog, pg_temp
as $$
begin
  if old.listing_id is not null and new.listing_id is distinct from old.listing_id then
    perform app.fail('INVALID_TRANSITION');
  end if;
  return new;
end $$;
create trigger guard before update on app.listing_photos
  for each row execute function app.guard_photo();

create function app.queue_deleted_photo() returns trigger
language plpgsql security definer set search_path = pg_catalog, pg_temp
as $$
begin
  insert into app.storage_trash (storage_key) values (old.storage_key) on conflict do nothing;
  return null;
end $$;
create trigger queue after delete on app.listing_photos
  for each row execute function app.queue_deleted_photo();

revoke all on all functions in schema app from public;
