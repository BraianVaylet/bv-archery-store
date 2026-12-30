import { X509Certificate } from 'node:crypto';
import { rootCertificates } from 'node:tls';
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { assertDevelopment, readProject } from './project.ts';

const POOLER = 'aws-1-us-east-1.pooler.supabase.com';
const CERTIFICATE = new X509Certificate(rootCertificates[0] ?? '').toString();
const ENV = {
  DATABASE_URL: `postgresql://app_api.abc123:clave-api@${POOLER}:6543/postgres`,
  DATABASE_ADMIN_URL: `postgresql://postgres.abc123:clave-admin@${POOLER}:5432/postgres`,
  DATABASE_CA_CERT: CERTIFICATE,
  SUPABASE_URL: 'https://abc123.supabase.co',
  SUPABASE_SECRET_KEY: 'sb_secret_prueba',
};
const failure = (env: Record<string, string>) => {
  try {
    readProject({ ...ENV, ...env });
    return '';
  } catch (error) {
    return String(error);
  }
};

describe('readProject', () => {
  it('INF-4: con todo del mismo proyecto, sigue', () => {
    expect(readProject(ENV)).toEqual({
      ref: 'abc123',
      databaseUrl: ENV.DATABASE_URL,
      adminUrl: ENV.DATABASE_ADMIN_URL,
      caCert: CERTIFICATE,
      supabaseUrl: ENV.SUPABASE_URL,
      secretKey: ENV.SUPABASE_SECRET_KEY,
    });
  });

  it.each(Object.keys(ENV))('INF-4: sin %s no corre, y dice cuál falta', (name) => {
    expect(failure({ [name]: '' })).toContain(name);
  });

  it.each([
    ['DATABASE_URL', ENV.DATABASE_URL.replace('abc123', 'otro456')],
    ['DATABASE_ADMIN_URL', ENV.DATABASE_ADMIN_URL.replace('abc123', 'otro456')],
    ['SUPABASE_URL', 'https://otro456.supabase.co'],
  ])('INF-4: con %s de otro proyecto no corre', (name, value) => {
    expect(failure({ [name]: value })).toContain('mismo proyecto');
  });

  it.each(['https://abc123.supabase.com', 'https://abc123.otro.test', 'https://abc123'])(
    'no le manda la clave secreta a %s',
    (address) => {
      expect(failure({ SUPABASE_URL: address })).toContain('SUPABASE_URL');
    },
  );

  it('la clave antigua no sirve: es la que hay que deshabilitar', () => {
    expect(failure({ SUPABASE_SECRET_KEY: 'eyJhbGciOiJIUzI1NiJ9' })).toContain(
      'SUPABASE_SECRET_KEY',
    );
  });

  it('ningún error muestra una clave ni una dirección', () => {
    const errors = [
      failure({ SUPABASE_URL: 'https://otro456.supabase.co' }),
      failure({ DATABASE_ADMIN_URL: 'clave-admin' }),
      failure({ DATABASE_URL: ENV.DATABASE_ADMIN_URL }),
      failure({ SUPABASE_URL: 'http://abc123.supabase.co' }),
    ];
    for (const error of errors) {
      expect(error).not.toBe('');
      expect(error).not.toMatch(/clave-|abc123|otro456|pooler|sb_secret/);
    }
  });
});

describe('assertDevelopment', () => {
  let pg: PGlite;
  beforeAll(async () => {
    pg = await PGlite.create();
  });
  afterAll(() => pg.close());

  it('INF-4: se niega si la base no dice que es la de desarrollo de este proyecto', async () => {
    const marks = [
      'default administrative connection database',
      'desarrollo',
      'desarrollo:otro456',
    ];
    await expect(assertDevelopment(pg, 'abc123')).rejects.toThrow('No se probó nada');
    for (const mark of marks) {
      await pg.exec(`comment on database postgres is '${mark}'`);
      await expect(assertDevelopment(pg, 'abc123'), mark).rejects.toThrow('No se probó nada');
    }
  });

  it('INF-4: con la marca, sigue', async () => {
    await pg.exec(`comment on database postgres is 'desarrollo:abc123'`);
    await expect(assertDevelopment(pg, 'abc123')).resolves.toBeUndefined();
  });
});
