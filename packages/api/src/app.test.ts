import { AppError, LIMITS } from '@bas/shared';
import { emailInput } from '@bas/shared/schemas';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from './app.ts';
import { createLogger } from './infra/logger.ts';
import { readBody } from './middleware/body.ts';
import { limitByNetwork } from './middleware/limits.ts';
import { createServices } from './services/index.ts';

const APP_URL = 'https://ejemplo.test';
const SECRETS = {
  email: 'persona@ejemplo.test',
  phone: '+5492910000001',
  cookie: 'q83vEjRWeJASNFZ4kBI0VniQEjRWeJASNFZ4kBI0Vng',
  ip: '203.0.113.7',
};

let logs: string[];
let app: ReturnType<typeof createApp>;

const start = (hashSecret = 'prueba') =>
  createApp({
    appUrl: APP_URL,
    logger: createLogger('info', (line) => logs.push(line)),
    web: null,
    clientIp: { header: 'X-Real-IP', hashSecret },
    services: createServices({
      transaction: async () => {
        throw Object.assign(new AppError('UNAVAILABLE'), { cause: new Error('sin base') });
      },
    }),
  });

beforeEach(() => {
  logs = [];
  app = start();
  app.get('/api/prueba/falla', () => {
    throw new Error(`no se pudo escribir a ${SECRETS.email} ni a ${SECRETS.phone}`);
  });
  app.get('/api/prueba/negocio', () => {
    throw new AppError('ALREADY_RATED');
  });
  app.get('/api/prueba/base', () => {
    throw Object.assign(new Error('INVALID_TRANSITION'), { code: 'BAS01' });
  });
  app.get('/api/prueba/base-rara', () => {
    throw Object.assign(new Error('OTRA_COSA'), { code: 'BAS01' });
  });
  app.post('/api/prueba/eco', async (c) => c.json(await readBody(c, emailInput)));
  app.delete('/api/prueba/link/:token', (c) => c.body(null, 204));
});

const post = (body: string, headers: Record<string, string> = {}) =>
  app.request('/api/prueba/eco', {
    method: 'POST',
    body,
    headers: { Origin: APP_URL, 'Content-Type': 'application/json', ...headers },
  });
const errorOf = async (response: Response) => {
  const { error } = (await response.json()) as { error: Record<string, unknown> };
  return error;
};

describe('GET /api/health', () => {
  it('responde sin tocar la base', async () => {
    const response = await app.request('/api/health');
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: 'ok' });
  });
});

describe('errores', () => {
  it('uno de negocio lleva su código, su estado y un identificador', async () => {
    const response = await app.request('/api/prueba/negocio');
    expect(response.status).toBe(409);
    expect(await errorOf(response)).toEqual({
      code: 'ALREADY_RATED',
      requestId: expect.stringMatching(/^[0-9a-f]{8}$/),
    });
  });

  it('uno que levanta la base sale igual', async () => {
    const response = await app.request('/api/prueba/base');
    expect(response.status).toBe(409);
    expect(await errorOf(response)).toMatchObject({ code: 'INVALID_TRANSITION' });
    expect((await app.request('/api/prueba/base-rara')).status).toBe(500);
  });

  it('uno inesperado no cuenta nada, y se encuentra en el log por su identificador', async () => {
    const response = await app.request('/api/prueba/falla');
    expect(response.status).toBe(500);
    const error = await errorOf(response);
    expect(error).toEqual({ code: 'INTERNAL', requestId: expect.any(String) });
    const entry = logs.map((line) => JSON.parse(line)).find((line) => line.err);
    expect(entry).toMatchObject({ requestId: error.requestId, level: 50 });
    expect(entry.err.stack).toContain('app.test.ts');
  });

  it('sin base da 503, y el log dice por qué', async () => {
    const headers = { Cookie: `__Host-bas_session=${SECRETS.cookie}` };
    const response = await app.request('/api/session', { headers });
    expect(response.status).toBe(503);
    expect(await errorOf(response)).toMatchObject({ code: 'UNAVAILABLE' });
    const entry = logs.map((line) => JSON.parse(line)).find((line) => line.err);
    expect(entry.err.cause.message).toBe('sin base');
  });

  it('una ruta que no existe da 404 con la misma forma', async () => {
    const response = await app.request('/api/no-existe');
    expect(response.status).toBe(404);
    expect(await errorOf(response)).toMatchObject({ code: 'NOT_FOUND' });
  });
});

describe('cabeceras', () => {
  it.each(['/api/health', '/api/prueba/falla', '/api/no-existe'])('%s las lleva', async (path) => {
    const { headers } = await app.request(path);
    expect(headers.get('Content-Security-Policy')).toContain("default-src 'none'");
    expect(headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(headers.get('Strict-Transport-Security')).toContain('max-age=');
  });

  it('la API no se guarda en caché, salvo que la ruta lo pida', async () => {
    app.get('/api/prueba/cache', (c) => c.text('x', 200, { 'Cache-Control': 'max-age=60' }));
    const cacheOf = async (path: string) => (await app.request(path)).headers.get('Cache-Control');
    expect(await cacheOf('/api/health')).toBe('no-store');
    expect(await cacheOf('/api/prueba/falla')).toBe('no-store');
    expect(await cacheOf('/api/prueba/cache')).toBe('max-age=60');
  });
});

describe('control de `Origin`', () => {
  it.each(['https://otro.test', 'null', 'https://ejemplo.test.otro.test', 'http://ejemplo.test'])(
    'un POST desde %s da 403',
    async (Origin) => {
      const response = await post('{"email":"a@ejemplo.test"}', { Origin });
      expect(response.status).toBe(403);
      expect(await errorOf(response)).toMatchObject({ code: 'BAD_ORIGIN' });
    },
  );

  it.each(['POST', 'PUT', 'PATCH', 'DELETE'])('un %s sin `Origin` da 403', async (method) => {
    const response = await app.request('/api/prueba/eco', { method });
    expect(response.status).toBe(403);
  });

  it('un GET no lo necesita', async () => {
    const response = await app.request('/api/health', { headers: { Origin: 'https://otro.test' } });
    expect(response.status).toBe(200);
    expect(response.headers.get('Access-Control-Allow-Origin')).toBeNull();
  });
});

describe('cuerpo', () => {
  it('se valida y se limpia', async () => {
    const response = await post('{"email":" A@Ejemplo.TEST "}');
    expect(await response.json()).toEqual({ email: 'a@ejemplo.test' });
  });

  it('un campo inválido o desconocido se nombra', async () => {
    const response = await post('{"email":"x","rol":"admin"}');
    expect(response.status).toBe(400);
    expect(await errorOf(response)).toMatchObject({
      code: 'VALIDATION',
      fields: { email: 'INVALID', rol: 'UNKNOWN' },
    });
  });

  it.each([
    ['JSON cortado', '{"email":', {}],
    ['vacío', '', {}],
    ['otro tipo', 'email=a@ejemplo.test', { 'Content-Type': 'application/x-www-form-urlencoded' }],
    [
      'un tipo que lo simula',
      '{"email":"a@ejemplo.test"}',
      { 'Content-Type': 'text/plain; application/json' },
    ],
  ])('%s: 400', async (_, body, headers) => {
    const response = await post(body, headers);
    expect(response.status).toBe(400);
    expect(await errorOf(response)).toMatchObject({ code: 'VALIDATION' });
  });

  it('uno enorme se corta sin leerlo entero', async () => {
    const response = await post(`{"email":"${'x'.repeat(LIMITS.request.maxJsonBytes)}"}`);
    expect(response.status).toBe(400);
  });
});

describe('límites de uso por IP', () => {
  const limited = async (ip: string | null, headers: Record<string, string> = {}) =>
    app.request('/api/prueba/limitada', {
      headers: { ...headers, ...(ip !== null && { 'X-Real-IP': ip }) },
    });
  beforeEach(() => {
    const limit = limitByNetwork([{ max: 2, seconds: 60 }]);
    app.get('/api/prueba/limitada', limit, (c) => c.body(null, 204));
  });

  it('pasado el tope da 429 y dice cuándo volver', async () => {
    expect((await limited(SECRETS.ip)).status).toBe(204);
    expect((await limited(SECRETS.ip)).status).toBe(204);
    const response = await limited(SECRETS.ip);
    expect(response.status).toBe(429);
    expect(await errorOf(response)).toEqual({
      code: 'RATE_LIMITED',
      requestId: expect.any(String),
    });
    expect(response.headers.get('Retry-After')).toBe('60');
    expect(response.headers.get('Cache-Control')).toBe('no-store');
  });

  it('otra IP no se entera', async () => {
    for (let use = 0; use < 3; use++) await limited(SECRETS.ip);
    expect((await limited('203.0.113.8')).status).toBe(204);
  });

  it('una cabecera inventada no lo esquiva', async () => {
    const forge = (use: number) => ({
      'X-Forwarded-For': `198.51.100.${use}`,
      Forwarded: `for=198.51.100.${use}`,
      'X-Client-IP': `198.51.100.${use}`,
      'CF-Connecting-IP': `198.51.100.${use}`,
      'True-Client-IP': `198.51.100.${use}`,
      X_Real_IP: `198.51.100.${use}`,
    });
    for (let use = 0; use < 2; use++) await limited(SECRETS.ip, forge(use));
    expect((await limited(SECRETS.ip, forge(9))).status).toBe(429);
  });

  it('cambiar de dirección dentro de la misma red IPv6 tampoco', async () => {
    for (let use = 0; use < 2; use++) await limited(`2001:db8:1:2::${use}`);
    expect((await limited('2001:db8:1:2:ffff::9')).status).toBe(429);
    expect((await limited('2001:db8:1:3::9')).status).toBe(204);
  });

  it('sin una IP válida comparten una sola cuenta', async () => {
    for (const ip of [null, 'cualquiera']) await limited(ip);
    expect((await limited('otra cosa')).status).toBe(429);
  });
});

describe('logs', () => {
  it('anotan qué pasó, con la ruta y no la dirección', async () => {
    await app.request(`/api/prueba/link/${SECRETS.cookie}`, {
      method: 'DELETE',
      headers: { Origin: APP_URL, 'Content-Type': 'application/json' },
    });
    expect(JSON.parse(logs[0] ?? '')).toMatchObject({
      method: 'DELETE',
      route: '/api/prueba/link/:token',
      status: 204,
      ms: expect.any(Number),
      requestId: expect.any(String),
    });
  });

  describe('la IP va con hash', () => {
    const hashOf = async (headers: Record<string, string>, path = '/api/health') => {
      await app.request(path, { headers });
      return JSON.parse(logs.at(-1) ?? '').ipHash;
    };

    it('la misma da siempre lo mismo, y otra da otra cosa', async () => {
      const hash = await hashOf({ 'X-Real-IP': SECRETS.ip });
      expect(hash).toMatch(/^[0-9a-f]{16}$/);
      expect(await hashOf({ 'X-Real-IP': SECRETS.ip })).toBe(hash);
      expect(await hashOf({ 'X-Real-IP': '203.0.113.8' })).not.toBe(hash);
    });

    it('está también cuando el pedido falla o se rechaza', async () => {
      const hash = await hashOf({ 'X-Real-IP': SECRETS.ip });
      expect(await hashOf({ 'X-Real-IP': SECRETS.ip }, '/api/prueba/falla')).toBe(hash);
      await post('{}', { Origin: 'https://otro.test', 'X-Real-IP': SECRETS.ip });
      expect(JSON.parse(logs.at(-1) ?? '')).toMatchObject({ status: 403, ipHash: hash });
    });

    it('depende del secreto', async () => {
      const hash = await hashOf({ 'X-Real-IP': SECRETS.ip });
      app = start('otro secreto');
      expect(await hashOf({ 'X-Real-IP': SECRETS.ip })).not.toBe(hash);
    });

    it('si el proxy no la mandó, es nula', async () => {
      expect(await hashOf({})).toBeNull();
      expect(await hashOf({ 'X-Real-IP': 'cualquiera' })).toBeNull();
      expect(await hashOf({ 'X-Forwarded-For': SECRETS.ip })).toBeNull();
    });
  });

  it('no aparecen correo, celular, cookie, token ni IP', async () => {
    const headers = {
      'X-Real-IP': SECRETS.ip,
      Origin: APP_URL,
      'Content-Type': 'application/json',
      Cookie: `__Host-bas_session=${SECRETS.cookie}`,
    };
    await app.request(`/api/prueba/falla?correo=${SECRETS.email}`, { headers });
    await app.request(`/api/no-existe/${SECRETS.cookie}`, { headers });
    await post(`{"email":"${SECRETS.email}","phone":"${SECRETS.phone}"}`, headers);
    const all = logs.join('');
    expect(logs.length).toBeGreaterThanOrEqual(3);
    for (const secret of Object.values(SECRETS)) expect(all).not.toContain(secret);
  });
});
