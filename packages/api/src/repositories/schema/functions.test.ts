import { LIMITS } from '@bas/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestDb, type TestDb } from '../../test/db.ts';
import { createListing, createUser } from '../../test/factories.ts';
import { withUser } from '../database.ts';

let db: TestDb;
let seller: string;
let buyer: string;
beforeAll(async () => {
  db = await createTestDb();
  seller = await createUser(db, 'Ana Prueba');
  buyer = await createUser(db, 'Beto Prueba');
});
afterAll(() => db.close());

const as = async (user: string | null, sql: string, params: unknown[] = []) =>
  (await withUser(db, user, (tx) => tx.query<Record<string, unknown>>(sql, params))).rows;

describe('sesiones', () => {
  const resolve = (hash: Uint8Array) => as(null, 'select * from app.session_resolve($1)', [hash]);
  const create = async (user: string) => {
    const hash = crypto.getRandomValues(new Uint8Array(32));
    await as(null, 'select app.session_create($1, $2)', [hash, user]);
    return hash;
  };
  /** Hace de cuenta que la sesión se creó y se usó hace tantos días. */
  const age = (hash: Uint8Array, createdDays: number, idleDays: number) =>
    db.admin.query(
      `update app.sessions
       set created_at = now() - make_interval(days => $2),
           expires_at = expires_at - make_interval(days => $2),
           last_seen_at = now() - make_interval(days => $3)
       where id_hash = $1`,
      [hash, createdDays, idleDays],
    );

  it('una sesión dice de quién es', async () => {
    const [session] = await resolve(await create(seller));
    expect(session).toMatchObject({ user_id: seller, display_name: 'Ana Prueba' });
    expect(session?.email).toMatch(/@ejemplo\.test$/);
  });

  it('una desconocida no devuelve nada', async () => {
    expect(await resolve(new Uint8Array(32))).toEqual([]);
  });

  it('CTA-A11: vence a los 30 días sin uso', async () => {
    const hash = await create(seller);
    await age(hash, 0, LIMITS.session.idleDays);
    expect(await resolve(hash)).toEqual([]);
  });

  it('CTA-A11: usarla la renueva, hasta los 90 días', async () => {
    const hash = await create(seller);
    await age(hash, LIMITS.session.maxDays - 1, LIMITS.session.idleDays - 1);
    expect(await resolve(hash)).toHaveLength(1);
    const { rows } = await db.admin.query(
      `select last_seen_at > now() - interval '1 minute' as renewed from app.sessions where id_hash = $1`,
      [hash],
    );
    expect(rows).toEqual([{ renewed: true }]);
    await age(hash, 1, 0);
    expect(await resolve(hash)).toEqual([]);
  });

  it('CTA-A16: cerrarla la invalida, y solo a esa', async () => {
    const [one, other] = [await create(seller), await create(seller)];
    await as(null, 'select app.session_revoke($1)', [one]);
    expect(await resolve(one)).toEqual([]);
    expect(await resolve(other)).toHaveLength(1);
  });

  it('CTA-A14: cambiar la contraseña cierra todas las de esa persona', async () => {
    const [mine, theirs] = [await create(seller), await create(buyer)];
    await as(null, 'select app.session_revoke_all($1)', [seller]);
    expect(await resolve(mine)).toEqual([]);
    expect(await resolve(theirs)).toHaveLength(1);
  });
});

describe('contact_for', () => {
  const contact = (shortId: string) => as(null, 'select * from app.contact_for($1)', [shortId]);

  it('DET-A6: da el celular de una publicación activa, sin cuenta', async () => {
    const listing = await createListing(db, { sellerId: seller, title: 'Arco de prueba' });
    expect(await contact(listing.shortId)).toEqual([
      { phone_e164: listing.phone, seller_name: 'Ana Prueba', title: 'Arco de prueba' },
    ]);
  });

  it.each([
    ['vendida', { status: 'sold' as const }],
    ['eliminada', { status: 'deleted' as const }],
    ['oculta', { hidden: true }],
  ])('DET-A11, DET-A12: no da el de una %s', async (_, options) => {
    const { shortId } = await createListing(db, { sellerId: seller, ...options });
    expect(await contact(shortId)).toEqual([]);
  });

  it('un comodín no trae a todos', async () => {
    expect(await contact('%')).toEqual([]);
  });
});

describe('calificar', () => {
  const info = (user: string | null, sale: string) =>
    as(user, 'select * from app.rating_link_info($1)', [sale]);
  const submit = (user: string | null, sale: string, score = 5, comment: string | null = null) =>
    as(user, 'select app.submit_rating($1, $2, $3) as id', [sale, score, comment]);
  const soldListing = (soldDaysAgo = 0) =>
    createListing(db, { sellerId: seller, status: 'sold', title: 'Mira vendida', soldDaysAgo });
  const failsWith = (message: string) => ({ code: 'BAS01', message });

  it('CAL-A4: el link muestra a quién y por qué artículo, sin cuenta', async () => {
    const { saleId } = await soldListing();
    expect(await info(null, saleId)).toEqual([
      { state: 'open', seller_name: 'Ana Prueba', listing_title: 'Mira vendida' },
    ]);
  });

  it('CAL-A3: abrirlo no lo gasta', async () => {
    const { saleId } = await soldListing();
    await info(null, saleId);
    await info(buyer, saleId);
    await expect(submit(buyer, saleId, 4, 'Todo bien')).resolves.toHaveLength(1);
    const { rows } = await db.admin.query(
      'select seller_id, rater_id, score, comment from app.ratings where sale_id = $1',
      [saleId],
    );
    expect(rows).toEqual([{ seller_id: seller, rater_id: buyer, score: 4, comment: 'Todo bien' }]);
  });

  it('CAL-A2, CAL-A11: sirve una sola vez, para cualquiera', async () => {
    const { saleId } = await soldListing();
    await submit(buyer, saleId);
    await expect(submit(buyer, saleId)).rejects.toMatchObject(failsWith('ALREADY_RATED'));
    const other = await createUser(db);
    await expect(submit(other, saleId)).rejects.toMatchObject(failsWith('ALREADY_RATED'));
    expect(await info(other, saleId)).toMatchObject([{ state: 'used' }]);
  });

  it('CAL-A5: quien vendió no se califica', async () => {
    const { saleId } = await soldListing();
    expect(await info(seller, saleId)).toMatchObject([{ state: 'own' }]);
    await expect(submit(seller, saleId)).rejects.toMatchObject(failsWith('OWN_RATING_LINK'));
  });

  it('CAL-A8: sin sesión no se califica', async () => {
    const { saleId } = await soldListing();
    await expect(submit(null, saleId)).rejects.toMatchObject(failsWith('UNAUTHENTICATED'));
  });

  it('CAL-A12: vence justo a los 90 días', async () => {
    const lastDay = await soldListing(LIMITS.rating.linkDays - 1);
    expect(await info(buyer, lastDay.saleId)).toMatchObject([{ state: 'open' }]);
    const expired = await soldListing(LIMITS.rating.linkDays);
    expect(await info(buyer, expired.saleId)).toMatchObject([{ state: 'expired' }]);
    await expect(submit(buyer, expired.saleId)).rejects.toMatchObject(failsWith('LINK_EXPIRED'));
  });

  it('CAL-A13: anulada e inexistente se ven iguales', async () => {
    const { saleId, id } = await soldListing();
    await withUser(db, seller, async (tx) => {
      await tx.query('update app.sales set voided_at = now() where id = $1', [saleId]);
      await tx.query(`update app.listings set status = 'active' where id = $1`, [id]);
    });
    for (const sale of [saleId, crypto.randomUUID()]) {
      expect(await info(buyer, sale)).toEqual([]);
      await expect(submit(buyer, sale)).rejects.toMatchObject(failsWith('NOT_FOUND'));
    }
  });

  it.each([0, 6])('CAL-A6: %i no es un puntaje', async (score) => {
    const { saleId } = await soldListing();
    await expect(submit(buyer, saleId, score)).rejects.toMatchObject({ code: '23514' });
  });
});

describe('seller_stats', () => {
  const stats = async (user: string) =>
    (await as(null, 'select * from app.seller_stats($1)', [user]))[0];

  it('PER-A6: sin calificaciones, el promedio es nulo', async () => {
    const id = await createUser(db);
    expect(await stats(id)).toEqual({
      average: null,
      ratings: 0,
      by_score: [0, 0, 0, 0, 0],
      sales: 0,
      listings: 0,
    });
  });

  it('PER-A1, PER-A2: promedio, detalle, ventas y publicaciones', async () => {
    const id = await createUser(db);
    for (const score of [5, 5, 4]) {
      const { saleId } = await createListing(db, { sellerId: id, status: 'sold' });
      await as(buyer, 'select app.submit_rating($1, $2, null)', [saleId, score]);
    }
    await createListing(db, { sellerId: id });
    await createListing(db, { sellerId: id, hidden: true });
    await createListing(db, { sellerId: id, status: 'deleted' });

    const result = await stats(id);
    expect(result).toMatchObject({ ratings: 3, by_score: [0, 0, 0, 1, 2], sales: 3, listings: 4 });
    expect(result?.average).toBeCloseTo(14 / 3);
  });

  it('borrar una vendida no la descuenta; anular la venta, sí', async () => {
    const id = await createUser(db);
    const kept = await createListing(db, { sellerId: id, status: 'sold' });
    const voided = await createListing(db, { sellerId: id, status: 'sold' });
    await withUser(db, id, async (tx) => {
      await tx.query(`update app.listings set status = 'deleted' where id = $1`, [kept.id]);
      await tx.query('update app.sales set voided_at = now() where id = $1', [voided.saleId]);
      await tx.query(`update app.listings set status = 'active' where id = $1`, [voided.id]);
    });
    expect(await stats(id)).toMatchObject({ sales: 1, listings: 2 });
  });
});
