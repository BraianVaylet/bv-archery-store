import { describe, expect, it } from 'vitest';
import { readConfig } from './config.ts';

const env = { APP_URL: 'https://ejemplo.test', PORT: '8080', LOG_LEVEL: 'warn' };

describe('configuración', () => {
  it('lee las variables', () => {
    expect(readConfig(env)).toEqual({
      appUrl: 'https://ejemplo.test',
      port: 8080,
      logLevel: 'warn',
    });
  });

  it('`PORT` y `LOG_LEVEL` tienen un valor por defecto', () => {
    expect(readConfig({ APP_URL: env.APP_URL })).toMatchObject({ port: 3000, logLevel: 'info' });
    expect(readConfig({ APP_URL: env.APP_URL, PORT: '', LOG_LEVEL: '' })).toMatchObject({
      port: 3000,
    });
  });

  it('la barra final de `APP_URL` no rompe la comparación con `Origin`', () => {
    expect(readConfig({ APP_URL: 'http://localhost:5173/' }).appUrl).toBe('http://localhost:5173');
  });

  it.each([
    ['falta', {}, 'APP_URL'],
    ['está vacía', { APP_URL: '' }, 'APP_URL'],
    ['no es una dirección', { APP_URL: 'ejemplo' }, 'APP_URL'],
    ['no es segura', { APP_URL: 'http://ejemplo.test' }, 'APP_URL'],
    ['tiene una ruta', { APP_URL: 'https://ejemplo.test/app' }, 'APP_URL'],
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
});
