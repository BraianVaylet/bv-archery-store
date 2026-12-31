import type { ListingStatus } from '@bas/shared';
import { LISTING_STATUSES } from '@bas/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestDb, type TestDb } from '../../test/db.ts';
import { createListing, createPhoto, createUser, type TestListing } from '../../test/factories.ts';
import { type Tx, withUser } from '../database.ts';

const INVALID_TRANSITION = { code: 'BAS01', message: 'INVALID_TRANSITION' };

let db: TestDb;
let ana: string;
beforeAll(async () => {
  db = await createTestDb();
  ana = await createUser(db);
});
afterAll(() => db.close());

const asAna = <T>(run: (tx: Tx) => Promise<T>) => withUser(db, ana, run);
const listingOf = (options: Parameters<typeof createListing>[1] = {}) =>
  createListing(db, { sellerId: ana, ...options });
const setStatus = (tx: Tx, id: string, status: ListingStatus) =>
  tx.query('update app.listings set status = $2 where id = $1', [id, status]);

/** Lo que hacen los repositorios al vender y al volver a publicar. */
const sell = (listing: TestListing) =>
  asAna(async (tx) => {
    await setStatus(tx, listing.id, 'sold');
    await tx.query(
      'insert into app.sales (listing_id, seller_id, title_snapshot) select id, seller_id, title from app.listings where id = $1',
      [listing.id],
    );
  });
const voidSale = (tx: Tx, listing: TestListing) =>
  tx.query('update app.sales set voided_at = now() where listing_id = $1 and voided_at is null', [
    listing.id,
  ]);
const reopen = (listing: TestListing) =>
  asAna(async (tx) => {
    await voidSale(tx, listing);
    await setStatus(tx, listing.id, 'active');
  });
const rate = async (listing: TestListing) =>
  db.admin.query(
    'insert into app.ratings (sale_id, seller_id, rater_id, score) values ($1, $2, $3, 4)',
    [listing.saleId, listing.sellerId, await createUser(db)],
  );

describe('estados de una publicación', () => {
  const VALID = ['active→sold', 'sold→active', 'active→deleted', 'sold→deleted'];
  const pairs = LISTING_STATUSES.flatMap((from) =>
    LISTING_STATUSES.filter((to) => to !== from).map((to) => [from, to] as const),
  );

  it.each(pairs)('%s → %s', async (from, to) => {
    const listing = await listingOf({ status: from });
    const change = asAna(async (tx) => {
      if (from === 'sold' && to === 'active') await voidSale(tx, listing);
      await setStatus(tx, listing.id, to);
      if (to === 'sold') {
        await tx.query(
          `insert into app.sales (listing_id, seller_id, title_snapshot) values ($1, $2, 'x')`,
          [listing.id, ana],
        );
      }
    });
    if (VALID.includes(`${from}→${to}`)) await expect(change).resolves.toBeUndefined();
    else await expect(change).rejects.toMatchObject(INVALID_TRANSITION);
  });

  it('una eliminada tampoco revive como superusuario', async () => {
    const { id } = await listingOf({ status: 'deleted' });
    const revive = db.admin.query(`update app.listings set status = 'active' where id = $1`, [id]);
    await expect(revive).rejects.toMatchObject(INVALID_TRANSITION);
  });
});

describe('editar', () => {
  const edit = (id: string) =>
    asAna((tx) => tx.query(`update app.listings set title = 'Título nuevo' where id = $1`, [id]));

  it('MIS-A5: no cambia la fecha de publicación', async () => {
    const { id } = await listingOf();
    const dates = async () =>
      (
        await db.admin.query<{ published_at: Date; updated_at: Date }>(
          'select published_at, updated_at from app.listings where id = $1',
          [id],
        )
      ).rows[0];
    const before = await dates();
    await edit(id);
    const after = await dates();
    expect(after?.published_at).toEqual(before?.published_at);
    expect(Number(after?.updated_at)).toBeGreaterThan(Number(before?.updated_at));
  });

  it.each([
    ['MIS-A6: una vendida', { status: 'sold' as const }],
    ['MOD-A5: una oculta', { hidden: true }],
    ['una eliminada', { status: 'deleted' as const }],
  ])('%s no se edita', async (_, options) => {
    const { id } = await listingOf(options);
    await expect(edit(id)).rejects.toMatchObject(INVALID_TRANSITION);
  });

  it('una oculta se puede borrar, no vender', async () => {
    const listing = await listingOf({ hidden: true });
    await expect(sell(listing)).rejects.toMatchObject(INVALID_TRANSITION);
    await expect(asAna((tx) => setStatus(tx, listing.id, 'deleted'))).resolves.toBeDefined();
  });

  it('moderación oculta y restaura, también una vendida', async () => {
    const { id } = await listingOf({ status: 'sold' });
    const hide = 'update app.listings set hidden_at = $2 where id = $1';
    await db.admin.query(hide, [id, new Date()]);
    await expect(db.admin.query(hide, [id, null])).resolves.toBeDefined();
  });
});

describe('borrar', () => {
  it('MIS-A7: se van el celular, las fotos y la descripción', async () => {
    const listing = await listingOf();
    await asAna((tx) => setStatus(tx, listing.id, 'deleted'));
    const { rows } = await db.admin.query(
      `select description,
              (select count(*)::int from app.listing_contacts where listing_id = l.id) as contacts,
              (select count(*)::int from app.listing_photos where listing_id = l.id) as photos,
              (select count(*)::int from app.storage_trash
               where storage_key = 'prueba/' || right(l.short_id, 6)) as queued
       from app.listings l where id = $1`,
      [listing.id],
    );
    expect(rows).toEqual([{ description: '[eliminada]', contacts: 0, photos: 0, queued: 1 }]);
  });

  it('MIS-A8: borrar una vendida conserva la venta y su calificación', async () => {
    const listing = await listingOf({ status: 'sold' });
    await rate(listing);
    await asAna((tx) => setStatus(tx, listing.id, 'deleted'));
    const { rows } = await db.admin.query(
      'select r.score, s.voided_at from app.sales s join app.ratings r on r.sale_id = s.id where s.id = $1',
      [listing.saleId],
    );
    expect(rows).toEqual([{ score: 4, voided_at: null }]);
  });

  it('CTA-A17: borrar la cuenta se lleva lo propio y deja anónimas las calificaciones dadas', async () => {
    const leaving = await createUser(db);
    const own = await createListing(db, { sellerId: leaving, status: 'sold' });
    await createPhoto(db, leaving);
    const bought = await listingOf({ status: 'sold' });
    await db.admin.query(
      'insert into app.ratings (sale_id, seller_id, rater_id, score) values ($1, $2, $3, 5)',
      [bought.saleId, ana, leaving],
    );

    // Como lo hace Supabase Auth: un rol que no llega a `app`.
    await db.admin.transaction(async (tx) => {
      await tx.exec('set local role supabase_auth_admin');
      await tx.query('delete from auth.users where id = $1', [leaving]);
    });

    const count = async (sql: string, id: string) =>
      (await db.admin.query<{ n: number }>(`select count(*)::int as n from ${sql}`, [id])).rows[0]
        ?.n;
    expect(await count('app.listings where seller_id = $1', leaving)).toBe(0);
    expect(await count('app.listing_contacts where listing_id = $1', own.id)).toBe(0);
    expect(await count('app.listing_photos where owner_id = $1', leaving)).toBe(0);
    expect(await count('app.sales where seller_id = $1', leaving)).toBe(0);
    expect(await count('app.ratings where sale_id = $1 and rater_id is null', bought.saleId)).toBe(
      1,
    );
  });
});

describe('fotos', () => {
  const attach = (tx: Tx, photo: string, listing: string, position: number) =>
    tx.query(
      `update app.listing_photos set listing_id = $2, position = $3
       where id = $1 and listing_id is null`,
      [photo, listing, position],
    );

  it('PUB-A2: hasta cuatro', async () => {
    const { id } = await listingOf();
    for (const position of [1, 2, 3]) {
      const photo = await createPhoto(db, ana);
      await asAna((tx) => attach(tx, photo, id, position));
    }
    const fifth = await createPhoto(db, ana);
    await expect(asAna((tx) => attach(tx, fifth, id, 4))).rejects.toMatchObject({ code: '23514' });
    await expect(asAna((tx) => attach(tx, fifth, id, 3))).rejects.toMatchObject({ code: '23505' });
  });

  it('PUB-A2: al menos una, controlada al confirmar', async () => {
    const { id, photoId } = await listingOf();
    const remove = (tx: Tx) => tx.query('delete from app.listing_photos where id = $1', [photoId]);
    await expect(asAna(remove)).rejects.toMatchObject({ code: 'BAS01', message: 'VALIDATION' });

    const other = await createPhoto(db, ana);
    const replace = asAna(async (tx) => {
      await remove(tx);
      await attach(tx, other, id, 0);
    });
    await expect(replace).resolves.toBeUndefined();
  });

  it('PUB-A2: publicar sin fotos no se puede', async () => {
    const insert = asAna((tx) =>
      tx.query(
        `insert into app.listings
           (short_id, seller_id, title, description, price_amount, price_currency, province, city)
         values ('SinFotos01', $1, 'Arco de prueba', 'Descripción de prueba', 1, 'ARS', 'B', 'Junín')`,
        [ana],
      ),
    );
    await expect(insert).rejects.toMatchObject({ code: 'BAS01', message: 'VALIDATION' });
  });

  it('PUB-A3: dos fotos intercambian lugar en una transacción', async () => {
    const { id, photoId } = await listingOf();
    const second = await createPhoto(db, ana);
    await asAna((tx) => attach(tx, second, id, 1));
    const move = 'update app.listing_photos set position = $2 where id = $1';
    await asAna(async (tx) => {
      await tx.query(move, [photoId, 1]);
      await tx.query(move, [second, 0]);
    });
    const { rows } = await db.admin.query(
      'select id from app.listing_photos where listing_id = $1 order by position',
      [id],
    );
    expect(rows).toEqual([{ id: second }, { id: photoId }]);
  });

  it('PUB-A19: una foto ya usada no pasa a otra publicación', async () => {
    const first = await listingOf();
    const second = await listingOf();
    const again = await asAna((tx) => attach(tx, first.photoId, second.id, 1));
    expect(again.rowCount).toBe(0);
    const steal = 'update app.listing_photos set listing_id = $2, position = 1 where id = $1';
    const forced = asAna((tx) => tx.query(steal, [first.photoId, second.id]));
    await expect(forced).rejects.toMatchObject({ code: 'BAS01' });
  });

  it('borrar una sin publicar encola su archivo', async () => {
    const photo = await createPhoto(db, ana);
    const { rows } = await asAna((tx) =>
      tx.query<{ storage_key: string }>(
        'delete from app.listing_photos where id = $1 returning storage_key',
        [photo],
      ),
    );
    const queued = await db.admin.query('select 1 from app.storage_trash where storage_key = $1', [
      rows[0]?.storage_key,
    ]);
    expect(queued.rows).toHaveLength(1);
  });
});

describe('ventas', () => {
  it('una sola venta vigente por publicación', async () => {
    const listing = await listingOf();
    await sell(listing);
    const again = asAna((tx) =>
      tx.query(
        `insert into app.sales (listing_id, seller_id, title_snapshot) values ($1, $2, 'x')`,
        [listing.id, ana],
      ),
    );
    await expect(again).rejects.toMatchObject({ code: '23505' });
  });

  it('vendida y venta van juntas: no queda una sin la otra', async () => {
    const active = await listingOf();
    const withoutSale = asAna((tx) => setStatus(tx, active.id, 'sold'));
    await expect(withoutSale).rejects.toMatchObject(INVALID_TRANSITION);

    const sold = await listingOf({ status: 'sold' });
    const withoutVoid = asAna((tx) => setStatus(tx, sold.id, 'active'));
    await expect(withoutVoid).rejects.toMatchObject(INVALID_TRANSITION);
    const withoutReopen = asAna((tx) => voidSale(tx, sold));
    await expect(withoutReopen).rejects.toMatchObject(INVALID_TRANSITION);
  });

  it('MIS-A13: volver a publicar anula la venta, y vender de nuevo crea otra', async () => {
    const listing = await listingOf({ status: 'sold' });
    await reopen(listing);
    await sell(listing);
    const { rows } = await db.admin.query(
      `select count(*)::int as total, count(*) filter (where voided_at is null)::int as live
       from app.sales where listing_id = $1`,
      [listing.id],
    );
    expect(rows).toEqual([{ total: 2, live: 1 }]);
  });

  it('MIS-A13: no se puede reabrir una venta calificada', async () => {
    const listing = await listingOf({ status: 'sold' });
    await rate(listing);
    await expect(reopen(listing)).rejects.toMatchObject({
      code: 'BAS01',
      message: 'ALREADY_RATED',
    });
  });

  it('una venta anulada no vuelve a valer', async () => {
    const listing = await listingOf({ status: 'sold' });
    await reopen(listing);
    const restore = asAna((tx) =>
      tx.query('update app.sales set voided_at = null where id = $1', [listing.saleId]),
    );
    await expect(restore).rejects.toMatchObject(INVALID_TRANSITION);
  });
});
