import { globSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm';
import { unaccent } from '@electric-sql/pglite/contrib/unaccent';
import type { Database } from '../repositories/database.ts';

const MIGRATIONS = fileURLToPath(new URL('../../../../supabase/migrations/', import.meta.url));

/**
 * Lo mínimo de Supabase que usan las migraciones. `migrator` imita a su rol `postgres`: no es
 * superusuario, pero puede crear roles y saltear RLS.
 */
const SUPABASE = `
  create role anon;
  create role authenticated;
  create role service_role bypassrls;
  create role migrator createrole bypassrls;
  grant create on database postgres to migrator;
  create schema extensions authorization migrator;
  create schema auth;
  create table auth.users (id uuid primary key default gen_random_uuid(), email varchar(255));
  grant usage on schema auth to migrator;
  grant all on auth.users to migrator;
  create role supabase_auth_admin;
  grant usage on schema auth to supabase_auth_admin;
  grant select, delete on auth.users to supabase_auth_admin;
  create schema storage;
  create table storage.buckets (
    id text primary key, name text not null unique, public boolean default false,
    file_size_limit bigint, allowed_mime_types text[]
  );
  grant usage on schema storage to migrator;
  grant all on storage.buckets to migrator;
`;

export interface TestDb extends Database {
  /** Como superusuario: para preparar datos y mirar lo que la API no puede. */
  admin: Pick<PGlite, 'query' | 'transaction'>;
  close(): Promise<void>;
}

/** Una base nueva en memoria, con las migraciones reales. `transaction` corre como `app_api`. */
export async function createTestDb(): Promise<TestDb> {
  const pg = await PGlite.create({ extensions: { pg_trgm, unaccent } });
  await pg.exec(SUPABASE);
  await pg.exec('set role migrator');
  for (const file of globSync('*.sql', { cwd: MIGRATIONS }).sort()) {
    await pg.exec(readFileSync(MIGRATIONS + file, 'utf8'));
  }
  await pg.exec('reset role');

  return {
    admin: pg,
    close: () => pg.close(),
    transaction: (run) =>
      pg.transaction(async (tx) => {
        await tx.exec('set local role app_api');
        return run({
          async query<Row>(sql: string, params?: unknown[]) {
            const { rows, affectedRows } = await tx.query<Row>(sql, params);
            return { rows, rowCount: affectedRows ?? 0 };
          },
        });
      }),
  };
}
