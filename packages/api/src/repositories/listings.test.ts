import { parseSearch } from '@bas/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createListings } from '../services/listings.ts';
import { createTestDb, type TestDb } from '../test/db.ts';
import { createUser } from '../test/factories.ts';
import type { Database } from './database.ts';

let db: TestDb;

beforeAll(async () => {
  db = await createTestDb();
  const sellerId = await createUser(db);
  await db.admin.transaction(async (tx) => {
    await tx.exec('set local session_replication_role = replica');
    await tx.query(
      `insert into app.listings (short_id, seller_id, title, description, price_amount,
         price_currency, province, city, brand, disciplines, published_at)
       select lpad(i::text, 10, '0'), $1, 'Mira ' || md5(i::text), 'Descripción ' || md5((-i)::text),
              i, case when i % 2 = 0 then 'ARS' else 'USD' end, 'B', 'Bahía Blanca',
              'Marca ' || md5((i % 50)::text), array['recurve'], now() - i * interval '1 minute'
       from generate_series(1, 1000) i`,
      [sellerId],
    );
    await tx.query(
      `insert into app.listing_photos (owner_id, listing_id, position, storage_key, width, height, bytes)
       select seller_id, id, 0, short_id, 800, 600, 1000 from app.listings`,
    );
  });
  // Un GIN recién cargado tiene todo en su lista de espera, y Postgres prefiere no usarlo.
  await db.admin.query('vacuum analyze');
});
afterAll(() => db.close());

/** Qué índices de `listings` se usaron al buscar, contados por Postgres dentro de la transacción. */
async function indexesUsedBy(query: string): Promise<string[]> {
  let used: string[] = [];
  const counting: Database = {
    transaction: (run) =>
      db.transaction(async (tx) => {
        const read = () =>
          tx.query<{ name: string; scans: number }>(
            `select indexrelname as name, pg_stat_get_xact_numscans(indexrelid)::int as scans
             from pg_stat_all_indexes where relname = 'listings' order by 1`,
          );
        const before = (await read()).rows;
        const result = await run(tx);
        const after = (await read()).rows;
        used = after.filter(({ scans }, i) => scans > (before[i]?.scans ?? 0)).map((r) => r.name);
        return result;
      }),
  };
  const params = new URLSearchParams(query);
  await createListings(counting).search(parseSearch((name) => params.getAll(name)));
  return used;
}

describe('con 1.000 publicaciones', () => {
  it.each([
    ['', 'listings_published_at_id_idx'],
    ['sort=price_asc', 'listings_price_currency_price_amount_id_idx'],
    ['sort=price_desc&max=500', 'listings_price_currency_price_amount_id_idx'],
    ['q=c4ca4238a0b923820dcc509a6f75849b', 'listings_search_idx'],
  ])('«%s» usa el índice %s', async (query, index) => {
    expect(await indexesUsedBy(query)).toContain(index);
  });
});
