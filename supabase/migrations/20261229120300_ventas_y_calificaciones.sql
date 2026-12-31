-- Ventas, calificaciones y las funciones que leen lo que RLS oculta.

create table app.sales (
  id             uuid primary key default gen_random_uuid(),
  listing_id     uuid not null references app.listings (id) on delete cascade,
  seller_id      uuid not null references app.profiles (id) on delete cascade,
  title_snapshot text not null,
  sold_at        timestamptz not null default now(),
  voided_at      timestamptz                      -- se llena al volver a publicar
);
create unique index sales_one_live on app.sales (listing_id) where voided_at is null;
create index on app.sales (seller_id);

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
create index on app.ratings (seller_id, created_at desc);
create index on app.ratings (rater_id);

alter table app.sales enable row level security;
alter table app.sales force row level security;
alter table app.ratings enable row level security;
alter table app.ratings force row level security;

grant select, insert (listing_id, seller_id, title_snapshot), update (voided_at) on app.sales to app_api;
create policy read_own on app.sales for select to app_api using (seller_id = (select app.uid()));
create policy insert_own on app.sales for insert to app_api
  with check (seller_id = (select app.uid())
              and exists (select 1 from app.listings l
                          where l.id = listing_id and l.seller_id = (select app.uid())
                            and l.status = 'sold'));
create policy update_own on app.sales for update to app_api using (seller_id = (select app.uid()));

-- Se escriben solo con `submit_rating`.
grant select on app.ratings to app_api;
create policy read_all on app.ratings for select to app_api using (true);

create function app.guard_sale() returns trigger
language plpgsql set search_path = pg_catalog, pg_temp
as $$
begin
  if old.voided_at is not null then
    perform app.fail('INVALID_TRANSITION');
  end if;
  if new.voided_at is not null and exists (select 1 from app.ratings where sale_id = old.id) then
    perform app.fail('ALREADY_RATED');
  end if;
  return new;
end $$;
create trigger guard before update on app.sales
  for each row execute function app.guard_sale();

-- Controles al confirmar: al menos una foto, y «vendida» si y solo si hay una venta vigente.
create function app.check_listing() returns trigger
language plpgsql security definer set search_path = pg_catalog, pg_temp
as $$
declare
  target uuid;
  listing_status text;
begin
  if tg_table_name = 'listings' then
    target := new.id;
  else
    target := coalesce(new.listing_id, old.listing_id);
  end if;

  select status into listing_status from app.listings where id = target;
  if not found or listing_status = 'deleted' then
    return null;
  end if;
  if not exists (select 1 from app.listing_photos where listing_id = target) then
    perform app.fail('VALIDATION');
  end if;
  if (listing_status = 'sold')
     <> exists (select 1 from app.sales where listing_id = target and voided_at is null) then
    perform app.fail('INVALID_TRANSITION');
  end if;
  return null;
end $$;
create constraint trigger check_at_commit after insert or update on app.listings
  deferrable initially deferred for each row execute function app.check_listing();
create constraint trigger check_at_commit after delete on app.listing_photos
  deferrable initially deferred for each row execute function app.check_listing();
create constraint trigger check_at_commit after insert or update on app.sales
  deferrable initially deferred for each row execute function app.check_listing();

-- El celular de una publicación, para armar la redirección a WhatsApp. Única salida para un tercero.
create function app.contact_for(p_short_id text)
returns table (phone_e164 text, seller_name text, title text)
language sql stable security definer set search_path = pg_catalog, pg_temp
as $$
  select c.phone_e164, p.display_name, l.title
  from app.listings l
  join app.listing_contacts c on c.listing_id = l.id
  join app.profiles p on p.id = l.seller_id
  where l.short_id = p_short_id and l.status = 'active' and l.hidden_at is null
$$;

-- `by_score` va del 1 al 5. Publicaciones son las activas más las ventas.
create function app.seller_stats(p_seller_id uuid)
returns table (average float8, ratings int, by_score int[], sales int, listings int)
language sql stable security definer set search_path = pg_catalog, pg_temp
as $$
  select r.average, r.total, r.by_score, s.total, s.total + l.total
  from (select avg(score)::float8 as average, count(*)::int as total,
               array[count(*) filter (where score = 1), count(*) filter (where score = 2),
                     count(*) filter (where score = 3), count(*) filter (where score = 4),
                     count(*) filter (where score = 5)]::int[] as by_score
        from app.ratings where seller_id = p_seller_id) r,
       (select count(*)::int as total from app.sales
        where seller_id = p_seller_id and voided_at is null) s,
       (select count(*)::int as total from app.listings
        where seller_id = p_seller_id and status = 'active' and hidden_at is null) l
$$;

-- Lo que muestra un link de calificación. La firma ya la revisó la API.
create function app.rating_link_info(p_sale_id uuid)
returns table (state text, seller_name text, listing_title text)
language sql stable security definer set search_path = pg_catalog, pg_temp
as $$
  select case
           when exists (select 1 from app.ratings r where r.sale_id = s.id) then 'used'
           when s.sold_at <= now() - interval '90 days' then 'expired'
           when s.seller_id = app.uid() then 'own'
           else 'open'
         end,
         p.display_name, s.title_snapshot
  from app.sales s
  join app.profiles p on p.id = s.seller_id
  where s.id = p_sale_id and s.voided_at is null
$$;

-- Todos los controles en una transacción. El `for update` ordena esto con volver a publicar:
-- gana el que llega primero y el otro ve el resultado.
create function app.submit_rating(p_sale_id uuid, p_score int, p_comment text) returns uuid
language plpgsql security definer set search_path = pg_catalog, pg_temp
as $$
declare
  sale app.sales;
  rating_id uuid;
begin
  if app.uid() is null then
    perform app.fail('UNAUTHENTICATED');
  end if;
  select * into sale from app.sales where id = p_sale_id and voided_at is null for update;
  if not found then
    perform app.fail('NOT_FOUND');
  elsif exists (select 1 from app.ratings where sale_id = sale.id) then
    perform app.fail('ALREADY_RATED');
  elsif sale.sold_at <= now() - interval '90 days' then
    perform app.fail('LINK_EXPIRED');
  elsif sale.seller_id = app.uid() then
    perform app.fail('OWN_RATING_LINK');
  end if;

  insert into app.ratings (sale_id, seller_id, rater_id, score, comment)
  values (sale.id, sale.seller_id, app.uid(), p_score, p_comment)
  returning id into rating_id;
  return rating_id;
end $$;

revoke all on all functions in schema app from public;
grant execute on function
  app.contact_for(text), app.seller_stats(uuid), app.rating_link_info(uuid),
  app.submit_rating(uuid, int, text)
to app_api;
