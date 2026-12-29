import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, describeError, request } from './client.ts';

const respond = (body: string | null, init?: ResponseInit) => {
  const fetch = vi.fn(async () => new Response(body, init));
  vi.stubGlobal('fetch', fetch);
  return fetch;
};
const fail = (error: Error) =>
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => {
      throw error;
    }),
  );

const errorOf = async (promise: Promise<unknown>) => {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error('no falló');
};

afterEach(() => vi.unstubAllGlobals());

describe('request', () => {
  it('devuelve el JSON', async () => {
    const fetch = respond('{"user":null}');
    expect(await request('/api/session')).toEqual({ user: null });
    expect(fetch).toHaveBeenCalledWith('/api/session', { method: 'GET' });
  });

  it.each([202, 204])('un %i sin cuerpo no es un error', async (status) => {
    respond(null, { status });
    expect(await request('/api/auth/logout', { method: 'POST' })).toBeUndefined();
  });

  it('manda el cuerpo como JSON, que es lo que exige la API', async () => {
    const fetch = respond(null, { status: 204 });
    await request('/api/account', { method: 'PATCH', body: { displayName: 'Ana' } });
    expect(fetch).toHaveBeenCalledWith('/api/account', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: '{"displayName":"Ana"}',
    });
  });

  it('trae el código, los campos y la referencia del error', async () => {
    respond('{"error":{"code":"VALIDATION","fields":{"title":"TOO_SHORT"},"requestId":"k3v9q1"}}', {
      status: 400,
    });
    const error = await errorOf(request('/api/listings', { method: 'POST', body: {} }));
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      code: 'VALIDATION',
      fields: { title: 'TOO_SHORT' },
      reference: 'k3v9q1',
    });
  });

  it.each(['<h1>Bad gateway</h1>', '', '{}', '{"error":{"code":"INVENTADO"}}', 'null'])(
    'un error que no es de la API es inesperado: %j',
    async (body) => {
      respond(body, { status: 502 });
      expect(await errorOf(request('/api/session'))).toMatchObject({ code: 'INTERNAL' });
    },
  );

  it('FUN-A8: si no hay red, es «sin conexión»', async () => {
    fail(new TypeError('Failed to fetch'));
    expect(await errorOf(request('/api/session'))).toMatchObject({ code: 'OFFLINE' });
  });

  it('un pedido cancelado a propósito no es «sin conexión»', async () => {
    const abort = new DOMException('cancelado', 'AbortError');
    fail(abort);
    const signal = AbortSignal.abort();
    expect(await errorOf(request('/api/session', { signal }))).toBe(abort);
  });
});

describe('describeError', () => {
  it('FUN-A8: sin conexión', () => {
    expect(describeError(new ApiError('OFFLINE'))).toEqual({
      message: 'Sin conexión. Revisá tu señal y probá de nuevo.',
    });
  });

  it('FUN-A10: un error inesperado lleva su código', () => {
    const error = new ApiError('INTERNAL', { requestId: 'k3v9q1' });
    expect(describeError(error)).toEqual({
      message: 'Algo salió mal. Probá de nuevo.',
      reference: 'k3v9q1',
    });
  });

  it('FUN-A10: nunca un mensaje técnico', () => {
    expect(describeError(new TypeError('x is not a function'))).toEqual({
      message: 'Algo salió mal. Probá de nuevo.',
    });
  });

  it('FUN-A11: el texto sale del catálogo', () => {
    expect(describeError(new ApiError('ALREADY_RATED')).message).toBe(
      'Esta venta ya tiene su calificación.',
    );
  });

  it('un archivo de la app que no se pudo bajar sin red también es «sin conexión»', () => {
    vi.stubGlobal('navigator', { onLine: false });
    expect(describeError(new TypeError('Failed to fetch dynamically imported module'))).toEqual({
      message: 'Sin conexión. Revisá tu señal y probá de nuevo.',
    });
  });
});
