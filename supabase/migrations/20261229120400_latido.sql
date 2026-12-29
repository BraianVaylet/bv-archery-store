-- Una sola fila que se lee y se escribe para que Supabase no pause el proyecto (ADR-007).

create table app.heartbeat (
  id      smallint primary key check (id = 1),
  beat_at timestamptz not null,
  source  text not null
);
insert into app.heartbeat values (1, now(), 'migration');

alter table app.heartbeat enable row level security;
alter table app.heartbeat force row level security;
grant select, update (beat_at, source) on app.heartbeat to app_api;
create policy read_all on app.heartbeat for select to app_api using (true);
create policy update_all on app.heartbeat for update to app_api using (true);
