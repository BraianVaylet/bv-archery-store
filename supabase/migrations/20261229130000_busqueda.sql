-- Búsqueda por texto. Con RLS, Postgres no usa los índices de texto: sus operadores no prometen
-- callar lo que ven, así que primero revisa la política fila por fila. Por eso va en una función
-- con permisos elevados, que solo devuelve identificadores de publicaciones a la venta.

-- Las que tienen todas las palabras. Una palabra que nadie escribió así se busca por parecido, en
-- título y marca: así «arco» no trae «marco», y «shibuia» trae «Shibuya».
-- Las que no dicen nada («de», «%») se ignoran; si no queda ninguna, no hay resultados.
create function app.search_listings(p_words text[], p_similarity real) returns setof uuid
language plpgsql stable security definer set search_path = pg_catalog, pg_temp
as $$
begin
  perform set_config('pg_trgm.word_similarity_threshold', p_similarity::text, true);
  return query
    with words as materialized (
      select distinct on (w.word) w.word, w.query
      from (select app.fold(word) as word,
                   plainto_tsquery('pg_catalog.spanish', app.fold(word)) as query
            from unnest(p_words) word) w
      where numnode(w.query) > 0
    ), exact as materialized (
      select w.word, l.id
      from words w
      join app.listings l on l.search @@ w.query
      where l.status = 'active' and l.hidden_at is null
    ), similar_to as (
      select w.word, l.id
      from words w
      join app.listings l on w.word operator(extensions.<%) app.fold(l.title)
                          or w.word operator(extensions.<%) l.brand_key
      where l.status = 'active' and l.hidden_at is null
        and not exists (select 1 from exact e where e.word = w.word)
    )
    select found.id
    from (select * from exact union all select * from similar_to) found
    group by found.id
    having count(*) = (select count(*) from words);
end $$;

revoke all on function app.search_listings(text[], real) from public;
grant execute on function app.search_listings(text[], real) to app_api;
