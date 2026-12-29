import type { Category, Condition, Currency, Discipline, Hand, Province, Sort } from '@bas/shared';
import type { Tx } from './database.ts';

/** Una lista vacía o un nulo no filtran. */
export interface ListingFilters {
  words: string[] | null;
  /** Desde qué parecido se perdona un error de tipeo, de 0 a 1. */
  similarity: number;
  category: Category[];
  discipline: Discipline[];
  condition: Condition[];
  hand: Hand[];
  brand: string[];
  province: Province[];
  currency: Currency | null;
  min: number | null;
  max: number | null;
}

/** Dónde quedó una lista: el valor por el que se ordena, como entero, y el que desempata. */
export interface Position {
  key: string;
  id: string;
}

export interface ListingCardRow {
  shortId: string;
  title: string;
  price: { amount: number; currency: Currency };
  condition: Condition | null;
  province: Province;
  city: string;
  cover: { id: string; width: number; height: number };
  publishedAt: Date;
  position: Position;
}

/** Tal cual en el índice parcial: si cambia el texto, Postgres deja de usarlo. */
const FOR_SALE = `l.status = 'active' and l.hidden_at is null`;

const FILTERS = `${FOR_SALE}
  and ($1::text[] is null or l.id in (select app.search_listings($1, $2::real)))
  and (cardinality($3::text[]) = 0 or l.category = any ($3))
  and (cardinality($4::text[]) = 0 or l.disciplines && $4)
  and (cardinality($5::text[]) = 0 or l.condition = any ($5))
  and (cardinality($6::text[]) = 0 or l.hand = any ($6))
  and (cardinality($7::text[]) = 0
       or l.brand_key = any (array(select app.fold(brand) from unnest($7) brand)))
  and (cardinality($8::text[]) = 0 or l.province = any ($8))`;

const PRICE = `($9::text is null or l.price_currency = $9)
  and ($10::int is null or l.price_amount >= $10)
  and ($11::int is null or l.price_amount <= $11)`;

const filterParams = (f: ListingFilters) => [
  f.words,
  f.similarity,
  f.category,
  f.discipline,
  f.condition,
  f.hand,
  f.brand,
  f.province,
  f.currency,
  f.min,
  f.max,
];

/** La fecha va en microsegundos: con los milisegundos de JavaScript se repetirían o saltearían. */
const ORDERS: Record<Sort, { key: string; after: string; by: string }> = {
  recent: {
    key: `(extract(epoch from l.published_at) * 1000000)::bigint`,
    after: `(l.published_at, l.id) <
            (timestamptz 'epoch' + $12::bigint * interval '1 microsecond', $13::uuid)`,
    by: 'l.published_at desc, l.id desc',
  },
  price_asc: {
    key: 'l.price_amount',
    after: '(l.price_amount, l.id) > ($12::bigint, $13::uuid)',
    by: 'l.price_amount, l.id',
  },
  price_desc: {
    key: 'l.price_amount',
    after: '(l.price_amount, l.id) < ($12::bigint, $13::uuid)',
    by: 'l.price_amount desc, l.id desc',
  },
};

export async function findListings(
  tx: Tx,
  filters: ListingFilters,
  { sort, after, limit }: { sort: Sort; after: Position | null; limit: number },
): Promise<ListingCardRow[]> {
  const order = ORDERS[sort];
  const { rows } = await tx.query<{
    id: string;
    key: string;
    short_id: string;
    title: string;
    price_amount: number;
    price_currency: Currency;
    condition: Condition | null;
    province: Province;
    city: string;
    published_at: Date;
    photo_id: string;
    width: number;
    height: number;
  }>(
    `select l.id, (${order.key})::text as key, l.short_id, l.title, l.price_amount,
            l.price_currency, l.condition, l.province, l.city, l.published_at,
            p.id as photo_id, p.width, p.height
     from app.listings l
     join app.listing_photos p on p.listing_id = l.id and p.position = 0
     where ${FILTERS} and ${PRICE} and ($13::uuid is null or ${order.after})
     order by ${order.by}
     limit $14`,
    [...filterParams(filters), after?.key ?? null, after?.id ?? null, limit],
  );
  return rows.map((row) => ({
    shortId: row.short_id,
    title: row.title,
    price: { amount: row.price_amount, currency: row.price_currency },
    condition: row.condition,
    province: row.province,
    city: row.city,
    cover: { id: row.photo_id, width: row.width, height: row.height },
    publishedAt: row.published_at,
    position: { key: row.key, id: row.id },
  }));
}

/** `otherCurrencyTotal` no mira el rango: los números de una moneda no dicen nada de la otra. */
export async function countListings(
  tx: Tx,
  filters: ListingFilters,
): Promise<{ total: number; otherCurrencyTotal: number }> {
  const { rows } = await tx.query<{ total: number; other: number }>(
    `select count(*) filter (where ${PRICE})::int as total,
            count(*) filter (where l.price_currency <> $9)::int as other
     from app.listings l
     where ${FILTERS}`,
    filterParams(filters),
  );
  return { total: rows[0]?.total ?? 0, otherCurrencyTotal: rows[0]?.other ?? 0 };
}

/** Cada marca con la forma en que más se la escribe. */
export async function findBrands(tx: Tx): Promise<{ name: string; count: number }[]> {
  const { rows } = await tx.query<{ name: string; count: number }>(
    `select mode() within group (order by l.brand) as name, count(*)::int as count
     from app.listings l
     where ${FOR_SALE} and l.brand_key is not null
     group by l.brand_key
     order by l.brand_key`,
  );
  return rows;
}
