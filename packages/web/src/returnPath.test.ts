import { describe, expect, it } from 'vitest';
import { returnPath, signInPath } from './returnPath.ts';

describe('returnPath', () => {
  it.each(['/', '/vender', '/mis-ventas/8f3/editar?paso=2#fotos', '/calificar/a.b'])(
    'FUN-A3: vuelve a %s',
    (path) => {
      expect(returnPath(path)).toBe(path);
    },
  );

  it.each([
    '//otro.com',
    '/\\otro.com',
    'https://otro.com',
    'javascript:alert(1)',
    // El navegador borra tabulaciones y saltos antes de leer la dirección.
    '/\t/otro.com',
    '/\n/otro.com',
    // Queda `//otro.com` recién al resolver los puntos.
    '/.//otro.com',
    '/a/..//otro.com',
    '/.\\/otro.com',
    ' //otro.com',
    'vender',
    '',
    null,
  ])('FUN-A3: %j lleva a /', (value) => {
    expect(returnPath(value)).toBe('/');
  });
});

describe('signInPath', () => {
  it('FUN-A2: lleva el destino, con sus parámetros', () => {
    const path = signInPath('/mis-ventas/8f3/editar?paso=2&foto=1');
    expect(path).toBe('/ingresar?volver=%2Fmis-ventas%2F8f3%2Feditar%3Fpaso%3D2%26foto%3D1');
    const volver = new URL(path, 'https://app.test').searchParams.get('volver');
    expect(returnPath(volver)).toBe('/mis-ventas/8f3/editar?paso=2&foto=1');
  });
});
