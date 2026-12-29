import { rootCertificates } from 'node:tls';
import { describe, expect, it } from 'vitest';
import { readConfig } from './config.ts';

const CERTIFICATE = rootCertificates[0] ?? '';
const DATABASE = {
  DATABASE_URL: 'postgresql://app_api.proyecto:clave@pooler.ejemplo.test:6543/postgres',
  DATABASE_CA_CERT: CERTIFICATE,
};
const env = { APP_URL: 'https://ejemplo.test', PORT: '8080', LOG_LEVEL: 'warn', ...DATABASE };

describe('configuración', () => {
  it('lee las variables', () => {
    expect(readConfig(env)).toEqual({
      appUrl: 'https://ejemplo.test',
      port: 8080,
      logLevel: 'warn',
      databaseUrl: DATABASE.DATABASE_URL,
      databaseCaCert: CERTIFICATE,
    });
  });

  it('`PORT` y `LOG_LEVEL` tienen un valor por defecto', () => {
    const { PORT, LOG_LEVEL, ...required } = env;
    expect(readConfig(required)).toMatchObject({ port: 3000, logLevel: 'info' });
    expect(readConfig({ ...required, PORT: '', LOG_LEVEL: '' })).toMatchObject({ port: 3000 });
  });

  it('la barra final de `APP_URL` no rompe la comparación con `Origin`', () => {
    expect(readConfig({ ...env, APP_URL: 'http://localhost:5173/' }).appUrl).toBe(
      'http://localhost:5173',
    );
  });

  it.each([
    ['falta', { ...env, APP_URL: undefined }, 'APP_URL'],
    ['está vacía', { ...env, APP_URL: '' }, 'APP_URL'],
    ['no es una dirección', { ...env, APP_URL: 'ejemplo' }, 'APP_URL'],
    ['no es segura', { ...env, APP_URL: 'http://ejemplo.test' }, 'APP_URL'],
    ['tiene una ruta', { ...env, APP_URL: 'https://ejemplo.test/app' }, 'APP_URL'],
    ['no es un puerto', { ...env, PORT: 'abc' }, 'PORT'],
    ['no es un nivel', { ...env, LOG_LEVEL: 'todo' }, 'LOG_LEVEL'],
  ])('no arranca si una variable %s', (_, input, name) => {
    expect(() => readConfig(input)).toThrow(name);
  });

  it('nombra todas las que están mal, sin mostrar sus valores', () => {
    const read = () => readConfig({ APP_URL: 'secreto-mal-pegado', PORT: 'otro-secreto' });
    expect(read).toThrow(/APP_URL.*PORT/s);
    expect(read).not.toThrow(/secreto/);
  });

  describe('la base', () => {
    const withUrl = (url: string) => () => readConfig({ ...env, DATABASE_URL: url });
    const HOST = 'pooler.ejemplo.test:6543/postgres';

    it.each([
      ['falta', ''],
      ['no es de Postgres', `https://app_api:clave@${HOST}`],
      // Con el dueño de las tablas, RLS no frena nada.
      ['entra con otro rol', `postgresql://postgres.proyecto:clave@${HOST}`],
      ['entra con un rol parecido', `postgresql://app_api_admin:clave@${HOST}`],
      ['no dice con qué rol', `postgresql://${HOST}`],
      // `pg` le da prioridad a lo que diga la dirección: `sslmode` apagaría la verificación.
      ['trae parámetros', `postgresql://app_api:clave@${HOST}?sslmode=no-verify`],
    ])('no arranca si la dirección %s', (_, url) => {
      expect(withUrl(url)).toThrow('DATABASE_URL');
      expect(withUrl(url)).not.toThrow(/clave/);
    });

    it.each([
      ['falta', ''],
      ['no es un certificado', 'cualquier-cosa'],
    ])('no arranca si el certificado %s', (_, value) => {
      expect(() => readConfig({ ...env, DATABASE_CA_CERT: value })).toThrow('DATABASE_CA_CERT');
    });

    it('en la propia máquina no hace falta certificado', () => {
      const local = 'postgresql://app_api@localhost:5432/postgres';
      const config = readConfig({ ...env, DATABASE_URL: local, DATABASE_CA_CERT: '' });
      expect(config).toMatchObject({ databaseUrl: local, databaseCaCert: null });
    });
  });
});
