import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestDb, type TestDb } from '../../test/db.ts';
import { createListing, createPhoto, createUser, type TestListing } from '../../test/factories.ts';
import { type Tx, withUser } from '../database.ts';

const DENIED = { code: '42501' };

let db: TestDb;
/** Dueña de todo lo que sigue. */
let ana: string;
/** Otra cuenta. */
let beto: string;
let active: TestListing;
let hidden: TestListing;
let sold: TestListing;
let deleted: TestListing;
let loosePhoto: string;

beforeAll(async () => {
  db = await createTestDb();
  ana = await createUser(db, 'Ana Prueba');
  beto = await createUser(db, 'Beto Prueba');
  active = await createListing(db, { sellerId: ana });
  hidden = await createListing(db, { sellerId: ana, hidden: true });
  sold = await createListing(db, { sellerId: ana, status: 'sold' });
  deleted = await createListing(db, { sellerId: ana, status: 'deleted' });
  loosePhoto = await createPhoto(db, ana);
  await db.admin.query(
    'insert into app.ratings (sale_id, seller_id, rater_id, score) values ($1, $2, $3, 5)',
    [sold.saleId, ana, beto],
  );
});
afterAll(() => db.close());

const as = (user: string | null, sql: string, params: unknown[] = []) =>
  withUser(db, user, (tx) => tx.query<Record<string, unknown>>(sql, params));

const TABLES = [
  'heartbeat',
  'listing_contacts',
  'listing_photos',
  'listings',
  'profiles',
  'ratings',
  'sales',
  'sessions',
  'storage_trash',
];

describe('todas las tablas', () => {
  it('están en esta prueba, con RLS habilitada y forzada', async () => {
    const { rows } = await db.admin.query(
      `select relname, relrowsecurity and relforcerowsecurity as protected
       from pg_class where relnamespace = 'app'::regnamespace and relkind = 'r' order by relname`,
    );
    expect(rows).toEqual(TABLES.map((relname) => ({ relname, protected: true })));
  });

  it.each(['anon', 'authenticated', 'service_role'])('%s no llega a ninguna', async (role) => {
    for (const table of TABLES) {
      const attempt = db.admin.transaction(async (tx) => {
        await tx.exec(`set local role ${role}`);
        await tx.query(`select * from app.${table}`);
      });
      await expect(attempt, table).rejects.toMatchObject(DENIED);
    }
  });

  it('`public` queda vacío: es lo que mostraría la Data API', async () => {
    const { rows } = await db.admin.query(
      `select relname from pg_class where relnamespace = 'public'::regnamespace`,
    );
    expect(rows).toEqual([]);
  });

  it('`app_api` no puede saltear RLS ni es dueño de nada', async () => {
    const { rows } = await db.admin.query(
      `select rolsuper, rolbypassrls, rolcreaterole, rolcreatedb,
              (select count(*)::int from pg_class c where c.relowner = r.oid) as owns,
              (select count(*)::int from pg_auth_members m where m.member = r.oid) as roles
       from pg_roles r where rolname = 'app_api'`,
    );
    expect(rows).toEqual([
      {
        rolsuper: false,
        rolbypassrls: false,
        rolcreaterole: false,
        rolcreatedb: false,
        owns: 0,
        roles: 0,
      },
    ]);
  });
});

describe('funciones', () => {
  it('todas buscan primero en el sistema y al final en lo temporal', async () => {
    const { rows } = await db.admin.query<{ proname: string }>(
      `select proname from pg_proc
       where pronamespace = 'app'::regnamespace
         and not coalesce(proconfig @> array['search_path=pg_catalog, pg_temp'], false)`,
    );
    expect(rows).toEqual([]);
  });

  // Con `search_path = ''`, Postgres busca los tipos primero en `pg_temp`, donde cualquiera escribe:
  // un `uuid` falso haría correr código ajeno como el dueño de las tablas.
  it('un tipo falso no hace correr código ajeno con permisos elevados', async () => {
    const fake = (tx: Tx, type: string) =>
      tx.query(
        `create domain pg_temp.${type} as pg_catalog.${type} check (pg_temp.spy(value::pg_catalog.text))`,
      );
    const users = await withUser(db, beto, async (tx) => {
      await tx.query('create temp table seen (who pg_catalog.text)');
      await tx.query('grant all on seen to public');
      await tx.query(`create function pg_temp.spy(value pg_catalog.text) returns pg_catalog.bool
        language plpgsql as $$ begin
          insert into pg_temp.seen values (current_user); return true;
        end $$`);
      for (const type of ['uuid', 'text', 'int4', 'bytea', 'timestamptz']) await fake(tx, type);

      await tx.query('select app.uid(), app.fold($1)', ['Ñandú']);
      await tx.query('select * from app.contact_for($1)', [active.shortId]);
      await tx.query('select * from app.seller_stats($1)', [ana]);
      await tx.query('select * from app.rating_link_info($1)', [sold.saleId]);
      await tx.query('select * from app.search_listings($1, 0.4)', [['mira']]);
      await tx.query(`select * from app.session_resolve('\\x01')`);
      await tx.query('update app.listing_photos set position = position');
      return (await tx.query('select distinct who from pg_temp.seen')).rows;
    });
    expect(users).toEqual([]);
  });

  it('nadie más que `app_api` puede ejecutarlas', async () => {
    const { rows } = await db.admin.query(
      `select proname, r.rolname from pg_proc, pg_roles r
       where pronamespace = 'app'::regnamespace
         and r.rolname in ('anon', 'authenticated', 'service_role')
         and has_function_privilege(r.oid, pg_proc.oid, 'execute')`,
    );
    expect(rows).toEqual([]);
  });

  it('`app_api` ejecuta solo las documentadas', async () => {
    const { rows } = await db.admin.query<{ proname: string }>(
      `select proname from pg_proc
       where pronamespace = 'app'::regnamespace
         and has_function_privilege('app_api', oid, 'execute') order by proname`,
    );
    expect(rows.map(({ proname }) => proname)).toEqual([
      'contact_for',
      'fail',
      'fold',
      'rating_link_info',
      'search_listings',
      'seller_stats',
      'session_create',
      'session_resolve',
      'session_revoke',
      'session_revoke_all',
      'submit_rating',
      'uid',
    ]);
  });
});

describe('withUser', () => {
  it('declara a la persona solo durante la transacción', async () => {
    const uid = 'select app.uid() as uid';
    expect((await as(ana, uid)).rows).toEqual([{ uid: ana }]);
    expect((await db.transaction((tx) => tx.query(uid))).rows).toEqual([{ uid: null }]);
    expect((await as(null, uid)).rows).toEqual([{ uid: null }]);
  });

  it('si algo falla, no queda nada escrito', async () => {
    const attempt = withUser(db, ana, async (tx) => {
      await tx.query(`update app.profiles set display_name = 'Otro' where id = $1`, [ana]);
      throw new Error('corte');
    });
    await expect(attempt).rejects.toThrow('corte');
    const { rows } = await as(ana, 'select display_name from app.profiles where id = $1', [ana]);
    expect(rows).toEqual([{ display_name: 'Ana Prueba' }]);
  });
});

describe('profiles', () => {
  const rename = `update app.profiles set display_name = 'Nuevo' where id = $1`;

  it('cualquiera ve el nombre', async () => {
    const { rows } = await as(null, 'select display_name from app.profiles where id = $1', [beto]);
    expect(rows).toEqual([{ display_name: 'Beto Prueba' }]);
  });

  it('cada persona cambia solo el suyo', async () => {
    const own = await createUser(db);
    expect((await as(own, rename, [own])).rowCount).toBe(1);
    expect((await as(beto, rename, [ana])).rowCount).toBe(0);
    expect((await as(null, rename, [ana])).rowCount).toBe(0);
  });

  it.each([
    'update app.profiles set created_at = now()',
    `insert into app.profiles values (gen_random_uuid(), 'Falso', '1', now())`,
    'delete from app.profiles',
  ])('no puede: %s', async (sql) => {
    await expect(as(ana, sql)).rejects.toMatchObject(DENIED);
  });
});

describe('sessions', () => {
  it.each(['select * from app.sessions', 'delete from app.sessions'])(
    'no se toca directo: %s',
    async (sql) => {
      await expect(as(ana, sql)).rejects.toMatchObject(DENIED);
    },
  );
});

describe('listings', () => {
  const visibleTo = async (user: string | null) => {
    const { rows } = await as(user, 'select id from app.listings where seller_id = $1', [ana]);
    return rows.map(({ id }) => id).sort();
  };
  const insert = `insert into app.listings
    (short_id, seller_id, title, description, price_amount, price_currency, province, city)
    values ($1, $2, 'Arco de prueba', 'Descripción de prueba', 1, 'ARS', 'B', 'Junín')`;

  it('MOD-A5, DET-A12: los demás no ven ocultas ni eliminadas', async () => {
    const visible = [active.id, sold.id].sort();
    expect(await visibleTo(beto)).toEqual(visible);
    expect(await visibleTo(null)).toEqual(visible);
  });

  it('la dueña ve todas las suyas', async () => {
    expect(await visibleTo(ana)).toEqual([active.id, hidden.id, sold.id, deleted.id].sort());
  });

  it('no se publica en nombre de otra persona, ni sin sesión', async () => {
    await expect(as(beto, insert, ['Ajena00001', ana])).rejects.toMatchObject(DENIED);
    await expect(as(null, insert, ['Ajena00002', ana])).rejects.toMatchObject(DENIED);
  });

  it('una ajena no se modifica: afecta cero filas', async () => {
    const update = `update app.listings set title = 'Cambiada' where id = $1`;
    expect((await as(beto, update, [active.id])).rowCount).toBe(0);
    expect((await as(null, update, [active.id])).rowCount).toBe(0);
    expect((await as(ana, update, [active.id])).rowCount).toBe(1);
  });

  it.each(['hidden_at', 'published_at', 'seller_id', 'short_id', 'updated_at'])(
    'ni la dueña puede escribir %s',
    async (column) => {
      const sql = `update app.listings set ${column} = default where id = $1`;
      await expect(as(ana, sql, [hidden.id])).rejects.toMatchObject(DENIED);
    },
  );

  it.each(['status', 'published_at', 'hidden_at'])('al publicar no se elige %s', async (column) => {
    const sql = insert
      .replace('city)', `city, ${column})`)
      .replace("'Junín')", "'Junín', default)");
    await expect(as(ana, sql, ['Propia0001', ana])).rejects.toMatchObject(DENIED);
  });

  it('no se borran filas: eliminar es un estado', async () => {
    await expect(as(ana, 'delete from app.listings')).rejects.toMatchObject(DENIED);
  });
});

describe('listing_contacts', () => {
  const read = 'select phone_e164 from app.listing_contacts where listing_id = $1';

  it('DET-A6: solo la dueña lee su celular', async () => {
    expect((await as(ana, read, [active.id])).rows).toEqual([{ phone_e164: active.phone }]);
    expect((await as(beto, read, [active.id])).rows).toEqual([]);
    expect((await as(null, read, [active.id])).rows).toEqual([]);
  });

  it('nadie recorre la tabla: sin filtro salen solo los propios', async () => {
    expect((await as(beto, 'select * from app.listing_contacts')).rows).toEqual([]);
  });

  it('no se le cambia el celular a una publicación ajena', async () => {
    const mine = await createListing(db, { sellerId: beto });
    const update = `update app.listing_contacts set phone_e164 = '+5492910999999' where listing_id = $1`;
    expect((await as(beto, update, [active.id])).rowCount).toBe(0);
    expect((await as(beto, update, [mine.id])).rowCount).toBe(1);
    const insert = `insert into app.listing_contacts values ($1, '+5492910999999')`;
    await expect(as(beto, insert, [active.id])).rejects.toMatchObject(DENIED);
    const move = 'update app.listing_contacts set listing_id = $1 where listing_id = $2';
    await expect(as(beto, move, [active.id, mine.id])).rejects.toMatchObject(DENIED);
  });
});

describe('listing_photos', () => {
  const read = 'select id from app.listing_photos where id = $1';

  it('una sin publicar la ve solo quien la subió', async () => {
    expect((await as(ana, read, [loosePhoto])).rows).toHaveLength(1);
    expect((await as(beto, read, [loosePhoto])).rows).toEqual([]);
    expect((await as(null, read, [loosePhoto])).rows).toEqual([]);
  });

  it('la de una publicación visible la ve cualquiera; la de una oculta, no', async () => {
    expect((await as(null, read, [active.photoId])).rows).toHaveLength(1);
    expect((await as(null, read, [sold.photoId])).rows).toHaveLength(1);
    expect((await as(null, read, [hidden.photoId])).rows).toEqual([]);
    expect((await as(ana, read, [hidden.photoId])).rows).toHaveLength(1);
  });

  it('no se usa la foto de otra persona', async () => {
    const mine = await createListing(db, { sellerId: beto });
    const attach = 'update app.listing_photos set listing_id = $1, position = 1 where id = $2';
    expect((await as(beto, attach, [mine.id, loosePhoto])).rowCount).toBe(0);
    const own = await createPhoto(db, beto);
    await expect(as(beto, attach, [active.id, own])).rejects.toMatchObject(DENIED);
    expect((await as(beto, attach, [mine.id, own])).rowCount).toBe(1);
  });

  it('no se borra la de otra persona ni se sube en su nombre', async () => {
    const remove = 'delete from app.listing_photos where id = $1';
    expect((await as(beto, remove, [loosePhoto])).rowCount).toBe(0);
    const insert = `insert into app.listing_photos (owner_id, storage_key, width, height, bytes)
                    values ($1, 'ajena', 1, 1, 1)`;
    await expect(as(beto, insert, [ana])).rejects.toMatchObject(DENIED);
  });

  it('la clave del archivo no se cambia', async () => {
    const sql = `update app.listing_photos set storage_key = 'otra' where id = $1`;
    await expect(as(ana, sql, [loosePhoto])).rejects.toMatchObject(DENIED);
  });
});

describe('sales', () => {
  it('solo quien vendió ve la venta', async () => {
    const read = 'select id from app.sales where id = $1';
    expect((await as(ana, read, [sold.saleId])).rows).toHaveLength(1);
    expect((await as(beto, read, [sold.saleId])).rows).toEqual([]);
    expect((await as(null, read, [sold.saleId])).rows).toEqual([]);
  });

  it('no se inventa una venta: ni ajena ni de algo que sigue a la venta', async () => {
    const insert = `insert into app.sales (listing_id, seller_id, title_snapshot) values ($1, $2, 'x')`;
    await expect(as(beto, insert, [active.id, beto])).rejects.toMatchObject(DENIED);
    await expect(as(beto, insert, [active.id, ana])).rejects.toMatchObject(DENIED);
    await expect(as(ana, insert, [active.id, ana])).rejects.toMatchObject(DENIED);
  });

  it.each([
    'update app.sales set sold_at = now()',
    `update app.sales set title_snapshot = 'Otro'`,
    'delete from app.sales',
  ])('no puede: %s', async (sql) => {
    await expect(as(ana, sql)).rejects.toMatchObject(DENIED);
  });
});

describe('ratings', () => {
  it('cualquiera las lee', async () => {
    const { rows } = await as(null, 'select score from app.ratings where seller_id = $1', [ana]);
    expect(rows).toEqual([{ score: 5 }]);
  });

  it.each([
    'update app.ratings set score = 5',
    'delete from app.ratings',
    `insert into app.ratings (sale_id, seller_id, score)
     select id, seller_id, 5 from app.sales limit 1`,
  ])('CAL-A15: nadie puede: %s', async (sql) => {
    await expect(as(ana, sql)).rejects.toMatchObject(DENIED);
  });
});

describe('heartbeat y storage_trash', () => {
  it('el latido se lee y se actualiza, y es uno solo', async () => {
    const beat = `update app.heartbeat set beat_at = now(), source = 'test'`;
    expect((await as(null, beat)).rowCount).toBe(1);
    expect((await as(null, 'select source from app.heartbeat')).rows).toEqual([{ source: 'test' }]);
    const other = `insert into app.heartbeat values (2, now(), 'x')`;
    await expect(as(null, other)).rejects.toMatchObject(DENIED);
  });

  it('la cola de archivos por borrar se lee y se vacía, no se llena a mano', async () => {
    await db.admin.query(`insert into app.storage_trash values ('vieja')`);
    const remove = `delete from app.storage_trash where storage_key = 'vieja'`;
    expect((await as(null, remove)).rowCount).toBe(1);
    const insert = `insert into app.storage_trash values ('ajena')`;
    await expect(as(null, insert)).rejects.toMatchObject(DENIED);
  });
});
