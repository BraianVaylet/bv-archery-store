import { readConfig } from '../../config.ts';

/** Contra qué corre `pnpm test:supabase`. Ningún error de acá muestra claves ni direcciones. */

export interface Project {
  /** El identificador del proyecto en Supabase. */
  ref: string;
  databaseUrl: string;
  adminUrl: string;
  caCert: string;
  supabaseUrl: string;
  secretKey: string;
}

/**
 * Lo que dice de sí misma la base de desarrollo. La de producción no lo dice, y por eso no corre.
 * Nombra al proyecto: una marca copiada de otra base no sirve.
 */
const developmentMark = (ref: string) => `desarrollo:${ref}`;

export function readProject(env: Record<string, string | undefined>): Project {
  const { databaseUrl, databaseCaCert } = readConfig({
    ...env,
    // Con la propia máquina, lo que estas pruebas no usan es opcional.
    APP_URL: 'http://localhost',
  });
  const admin = URL.parse(env.DATABASE_ADMIN_URL ?? '');
  const supabase = URL.parse(env.SUPABASE_URL ?? '');
  const secretKey = env.SUPABASE_SECRET_KEY ?? '';

  const missing = [
    !databaseCaCert && 'DATABASE_URL (la del pooler, no la de tu máquina)',
    !admin?.password && 'DATABASE_ADMIN_URL',
    // Ahí se manda la clave secreta: un dominio parecido no alcanza.
    !/^https:\/\/[a-z0-9]+\.supabase\.co\/$/.test(supabase?.href ?? '') && 'SUPABASE_URL',
    !secretKey.startsWith('sb_secret_') && 'SUPABASE_SECRET_KEY',
  ].filter(Boolean);
  if (missing.length > 0 || !databaseCaCert || !admin || !supabase) {
    throw new Error(`Faltan en .env o están mal: ${missing.join(', ')}. No se probó nada.`);
  }

  const ref = new URL(databaseUrl).username.split('.')[1];
  if (!ref || admin.username !== `postgres.${ref}` || supabase.hostname !== `${ref}.supabase.co`) {
    throw new Error(
      'DATABASE_URL, DATABASE_ADMIN_URL y SUPABASE_URL no son del mismo proyecto. No se probó nada.',
    );
  }
  admin.search = '';
  return {
    ref,
    databaseUrl,
    adminUrl: admin.href,
    caCert: databaseCaCert,
    supabaseUrl: supabase.origin,
    secretKey,
  };
}

interface Queryable {
  query<Row>(sql: string): Promise<{ rows: Row[] }>;
}

export async function assertDevelopment(admin: Queryable, ref: string): Promise<void> {
  const { rows } = await admin.query<{ mark: string | null }>(
    `select shobj_description(oid, 'pg_database') as mark
     from pg_database where datname = current_database()`,
  );
  if (rows[0]?.mark !== developmentMark(ref)) {
    throw new Error(
      'Esta base no tiene la marca de desarrollo: puede ser la de producción. No se probó nada.',
    );
  }
}
