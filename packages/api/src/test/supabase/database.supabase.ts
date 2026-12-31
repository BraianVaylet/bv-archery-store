import { globSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { type Tx, withUser } from '../../repositories/database.ts';
import { connectPostgres } from '../../repositories/postgres.ts';
import { createListing, type TestListing } from '../factories.ts';
import { createAccount, type OpenProject, openProject } from './open.ts';
import { readProject } from './project.ts';

const DENIED = { code: '42501' };

let project: OpenProject;
/** Vende todo lo que sigue. */
let ana: string;
let beto: string;
let caro: string;

beforeAll(async () => {
  project = await openProject();
  ana = await createAccount(project, 'Ana Prueba');
  beto = await createAccount(project, 'Beto Prueba');
  caro = await createAccount(project, 'Caro Prueba');
});
afterAll(() => project?.close());

describe('INF-4: la base migrada', () => {
  it('tiene las mismas migraciones que el repositorio', async () => {
    const { rows } = await project.admin.query<{ file: string }>(
      `select version || '_' || name || '.sql' as file
       from supabase_migrations.schema_migrations order by version`,
    );
    const files = globSync('*.sql', { cwd: 'supabase/migrations' }).sort();
    expect(rows.map(({ file }) => file)).toEqual(files);
  });

  it('la API entra por el pooler con `app_api`, que no puede saltear RLS', async () => {
    const { rows } = await project.app.transaction((tx) =>
      tx.query(`select rolname, rolsuper, rolbypassrls from pg_roles where rolname = current_user`),
    );
    expect(rows).toEqual([{ rolname: 'app_api', rolsuper: false, rolbypassrls: false }]);
  });

  it('todas las tablas tienen RLS habilitada y forzada', async () => {
    const { rows } = await project.admin.query<{ relname: string; protected: boolean }>(
      `select relname, relrowsecurity and relforcerowsecurity as protected
       from pg_class where relnamespace = 'app'::regnamespace and relkind = 'r'`,
    );
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.filter((table) => !table.protected)).toEqual([]);
  });

  it.each(['anon', 'authenticated', 'service_role', 'authenticator'])(
    '%s no entra al esquema',
    async (role) => {
      const { rows } = await project.admin.query(
        `select has_schema_privilege($1, 'app', 'usage') as enters`,
        [role],
      );
      expect(rows).toEqual([{ enters: false }]);
    },
  );

  it.each(['auth.users', 'storage.objects', 'storage.buckets', 'vault.secrets'])(
    'la API no lee %s',
    async (table) => {
      const attempt = project.app.transaction((tx) => tx.query(`select 1 from ${table} limit 1`));
      await expect(attempt).rejects.toMatchObject(DENIED);
    },
  );

  it('la Data API está apagada', async () => {
    // Con una clave que no sirve también daría error: primero, que sirva.
    const accounts = await project.request('/auth/v1/admin/users?per_page=1');
    expect(accounts.status).toBe(200);
    // Prendida contesta PGRST205: busca la tabla y no la encuentra.
    const response = await project.request('/rest/v1/nada');
    expect(await response.json()).toMatchObject({ code: 'PGRST002' });
  });

  it('no acepta conexiones sin cifrar', async () => {
    const url = new URL(readProject(process.env).databaseUrl);
    // Si la aceptara, la contraseña de verdad no viaja.
    url.password = 'ninguna';
    const plain = connectPostgres({ url: url.href, caCert: null, onIdleError() {} });
    const attempt = plain.transaction((tx) => tx.query('select 1')).finally(plain.close);
    await expect(attempt).rejects.toMatchObject({
      cause: { message: expect.stringContaining('SSL connection is required') },
    });
  });
});

describe('INF-4: dos personas a la vez por el pooler', () => {
  it('DET-A6: con 40 transacciones mezcladas, cada una ve solo su celular', async () => {
    const phones = {
      [ana]: (await createListing(project, { sellerId: ana })).phone,
      [beto]: (await createListing(project, { sellerId: beto })).phone,
    };
    const seen = await Promise.all(
      Array.from({ length: 40 }, async (_, i) => {
        const user = i % 2 === 0 ? ana : beto;
        const { rows } = await withUser(project.app, user, (tx) =>
          tx.query('select phone_e164 from app.listing_contacts'),
        );
        return { user, rows };
      }),
    );
    for (const { user, rows } of seen) expect(rows).toEqual([{ phone_e164: phones[user] }]);
  });
});

describe('carreras: dos transacciones sobre la misma fila', () => {
  type Step = [user: string, run: (tx: Tx) => Promise<unknown>];

  /** Cuando esto termina, hay una transacción de la API esperando a otra. */
  async function untilBlocked() {
    for (let i = 0; i < 50; i++) {
      const { rows } = await project.admin.query<{ waiting: number }>(
        `select count(*)::int as waiting from pg_stat_activity
         where usename = 'app_api' and cardinality(pg_blocking_pids(pid)) > 0`,
      );
      if (rows[0]?.waiting) return;
    }
    throw new Error('la segunda nunca esperó a la primera: esto no probó una carrera');
  }

  /** Confirma `first` recién cuando `second` ya la está esperando. Devuelve cómo le fue a esta. */
  async function race([firstUser, first]: Step, [secondUser, second]: Step): Promise<string> {
    let outcome: Promise<string> | undefined;
    await withUser(project.app, firstUser, async (tx) => {
      await first(tx);
      outcome = withUser(project.app, secondUser, second).then(
        () => 'entró',
        (error: unknown) => (error instanceof Error ? error.message : String(error)),
      );
      await untilBlocked();
    });
    return outcome ?? '';
  }

  const rate =
    ({ saleId }: TestListing) =>
    (tx: Tx) =>
      tx.query('select app.submit_rating($1, 5, null)', [saleId]);
  const republish = (listing: TestListing) => async (tx: Tx) => {
    await tx.query(`update app.listings set status = 'active' where id = $1`, [listing.id]);
    await tx.query('update app.sales set voided_at = now() where id = $1', [listing.saleId]);
  };
  const sell = (listing: TestListing) => async (tx: Tx) => {
    await tx.query(`update app.listings set status = 'sold' where id = $1`, [listing.id]);
    await tx.query(
      `insert into app.sales (listing_id, seller_id, title_snapshot) values ($1, $2, 'x')`,
      [listing.id, listing.sellerId],
    );
  };
  const count = async (sql: string, id: string) =>
    (await project.admin.query<{ n: number }>(`select count(*)::int as n ${sql}`, [id])).rows[0]?.n;

  it('CAL-A15: dos calificaciones de la misma venta: queda la primera', async () => {
    const sold = await createListing(project, { sellerId: ana, status: 'sold' });
    expect(await race([beto, rate(sold)], [caro, rate(sold)])).toBe('ALREADY_RATED');
    expect(await count('from app.ratings where sale_id = $1', sold.saleId)).toBe(1);
  });

  it('volver a publicar le gana a una calificación que llega después', async () => {
    const sold = await createListing(project, { sellerId: ana, status: 'sold' });
    expect(await race([ana, republish(sold)], [beto, rate(sold)])).toBe('NOT_FOUND');
    expect(await count('from app.ratings where sale_id = $1', sold.saleId)).toBe(0);
  });

  it('MIS-A13: una calificación le gana a volver a publicar después', async () => {
    const sold = await createListing(project, { sellerId: ana, status: 'sold' });
    expect(await race([beto, rate(sold)], [ana, republish(sold)])).toBe('ALREADY_RATED');
    expect(
      await count(`from app.listings where id = $1 and status = 'sold'`, sold.id),
      'sigue vendida',
    ).toBe(1);
  });

  it('marcar vendida dos veces a la vez deja una sola venta', async () => {
    const active = await createListing(project, { sellerId: ana });
    expect(await race([ana, sell(active)], [ana, sell(active)])).toBe('INVALID_TRANSITION');
    expect(await count('from app.sales where listing_id = $1', active.id)).toBe(1);
  });
});
