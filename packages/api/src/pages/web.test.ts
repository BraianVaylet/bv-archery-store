import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { AppError, PAGE_PATHS } from '@bas/shared';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.ts';
import { createLogger } from '../infra/logger.ts';
import { SECURITY_HEADERS } from '../middleware/headers.ts';
import { createServices } from '../services/index.ts';
import { readWeb, type Web } from './web.ts';

const APP_URL = 'https://ejemplo.test';
const TOKEN = 'q83vEjRWeJASNFZ4kBI0Vng';
const INDEX = '<!doctype html><div id="root"></div>';
const SCRIPT = 'console.log("hola");'.repeat(200);

let folder: string;
let logs: string[];
let app: ReturnType<typeof createApp>;

beforeAll(() => {
  folder = mkdtempSync(join(tmpdir(), 'bas-web-'));
  mkdirSync(join(folder, 'dist/assets'), { recursive: true });
  writeFileSync(join(folder, 'secreto.txt'), 'no se publica');
  writeFileSync(join(folder, 'dist/index.html'), INDEX);
  writeFileSync(join(folder, 'dist/icon.svg'), '<svg/>');
  writeFileSync(join(folder, 'dist/assets/index-a1B2.js'), SCRIPT);
  writeFileSync(join(folder, 'dist/assets/letra-c3D4.woff2'), 'fuente');
});
afterAll(() => rmSync(folder, { recursive: true }));

const createWith = (web: Web | null) =>
  createApp({
    appUrl: APP_URL,
    logger: createLogger('info', (line) => logs.push(line)),
    clientIp: { header: 'X-Real-IP', hashSecret: 'prueba' },
    services: createServices({
      transaction: async () => {
        throw new AppError('UNAVAILABLE');
      },
    }),
    web,
  });

beforeEach(() => {
  logs = [];
  app = createWith(readWeb(join(folder, 'dist')));
});

const get = (path: string, headers: Record<string, string> = {}) => app.request(path, { headers });

const examples = PAGE_PATHS.map((path) => path.replace(':slug?', 'mira').replace(/:\w+/g, TOKEN));

describe('pantallas', () => {
  it.each([...examples, `/p/${TOKEN}`])('%s devuelve la web', async (path) => {
    const response = await get(path);
    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toBe('text/html; charset=utf-8');
    expect(await response.text()).toBe(INDEX);
  });

  it('se pregunta siempre si cambió: nombra los archivos de cada versión', async () => {
    expect((await get('/')).headers.get('Cache-Control')).toBe('no-cache');
  });

  it.each(['/no-existe', '/p', '/index.html', '/vender/otra/cosa'])(
    'FUN-A4: %s responde 404 con la web, que lo explica',
    async (path) => {
      const response = await get(path);
      expect(response.status).toBe(404);
      expect(await response.text()).toBe(INDEX);
    },
  );
});

describe('lo que no es una pantalla', () => {
  it.each(['/api/no-existe', '/media/no-existe.webp', '/assets/index-vieja.js'])(
    '%s da 404 en JSON y no se guarda',
    async (path) => {
      const response = await get(path);
      expect(response.status).toBe(404);
      expect(await response.json()).toMatchObject({ error: { code: 'NOT_FOUND' } });
      expect(response.headers.get('Cache-Control')).toBe('no-store');
    },
  );

  it('un POST a una pantalla también', async () => {
    const response = await app.request('/vender', { method: 'POST', headers: { Origin: APP_URL } });
    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({ error: { code: 'NOT_FOUND' } });
  });

  it('la API sigue en su lugar', async () => {
    expect(await (await get('/api/health')).json()).toEqual({ status: 'ok' });
  });
});

describe('archivos', () => {
  it('los de `assets` llevan un hash en el nombre: se guardan para siempre', async () => {
    const response = await get('/assets/index-a1B2.js');
    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toBe('text/javascript; charset=utf-8');
    expect(response.headers.get('Cache-Control')).toBe('public, max-age=31536000, immutable');
    expect(await response.text()).toBe(SCRIPT);
  });

  it('los demás se revisan cada vez', async () => {
    const { headers } = await get('/icon.svg');
    expect(headers.get('Content-Type')).toBe('image/svg+xml; charset=utf-8');
    expect(headers.get('Cache-Control')).toBe('no-cache');
  });

  it('el texto viaja comprimido si el navegador lo admite', async () => {
    const response = await get('/assets/index-a1B2.js', { 'Accept-Encoding': 'gzip, br' });
    expect(response.headers.get('Content-Encoding')).toBe('gzip');
    expect(response.headers.get('Vary')).toBe('Accept-Encoding');
    const body = Buffer.from(await response.arrayBuffer());
    expect(body.length).toBeLessThan(SCRIPT.length);
    expect(gunzipSync(body).toString()).toBe(SCRIPT);

    const plain = await get('/assets/index-a1B2.js', { 'Accept-Encoding': 'gzip;q=0' });
    expect(plain.headers.get('Content-Encoding')).toBeNull();
    // Sin esto, una copia intermedia le daría la comprimida a quien no la admite.
    expect(plain.headers.get('Vary')).toBe('Accept-Encoding');
  });

  it('una fuente ya viene comprimida', async () => {
    const response = await get('/assets/letra-c3D4.woff2', { 'Accept-Encoding': 'gzip' });
    expect(response.headers.get('Content-Type')).toBe('font/woff2');
    expect(response.headers.get('Content-Encoding')).toBeNull();
    expect(await response.text()).toBe('fuente');
  });

  it.each(['/', '/icon.svg'])('%s no se vuelve a mandar si no cambió', async (path) => {
    const tag = (await get(path)).headers.get('ETag') ?? '';
    const response = await get(path, { 'If-None-Match': tag });
    expect(response.status).toBe(304);
    expect(await response.text()).toBe('');
    expect((await get(path, { 'If-None-Match': '"otra"' })).status).toBe(200);
  });

  it.each([
    '/secreto.txt',
    '/../secreto.txt',
    '/%2e%2e/secreto.txt',
    '/..%2fsecreto.txt',
    '/..%5csecreto.txt',
    '/assets/..%2f..%2fsecreto.txt',
    '//secreto.txt',
  ])('%s no sale de la carpeta', async (path) => {
    const response = await get(path);
    expect(response.status).toBe(404);
    expect(await response.text()).not.toContain('no se publica');
  });
});

describe('cabeceras y logs', () => {
  it.each(['/', '/no-existe', '/assets/index-a1B2.js', '/assets/index-vieja.js'])(
    '%s lleva las de seguridad',
    async (path) => {
      const { headers } = await get(path);
      expect(Object.fromEntries(headers)).toMatchObject(
        Object.fromEntries(
          Object.entries(SECURITY_HEADERS).map(([name, value]) => [name.toLowerCase(), value]),
        ),
      );
    },
  );

  it('una respuesta sin cambios también las lleva', async () => {
    const tag = (await get('/')).headers.get('ETag') ?? '';
    const { headers } = await get('/', { 'If-None-Match': tag });
    expect(headers.get('Content-Security-Policy')).toContain("default-src 'none'");
  });

  it('un link de calificación no se indexa ni se cuenta a otro sitio, tampoco al volver', async () => {
    const path = `/calificar/${TOKEN}`;
    const first = await get(path);
    const again = await get(path, { 'If-None-Match': first.headers.get('ETag') ?? '' });
    expect([first.status, again.status]).toEqual([200, 304]);
    for (const { headers } of [first, again]) {
      expect(headers.get('Referrer-Policy')).toBe('no-referrer');
      expect(headers.get('X-Robots-Tag')).toBe('noindex');
    }
    expect((await get('/')).headers.get('X-Robots-Tag')).toBeNull();
  });

  it('si dos rutas coinciden, el log nombra la que respondió', async () => {
    app = createWith(null);
    app.get('/p/:shortId/whatsapp', (c) => c.redirect('/'));
    app.get('/p/:shortId/:slug?', (c) => c.text('web'));
    await get('/p/abc/whatsapp');
    expect(JSON.parse(logs.at(-1) ?? '')).toMatchObject({
      status: 302,
      route: '/p/:shortId/whatsapp',
    });
  });

  it('un link de calificación no queda en los logs, exista o no la pantalla', async () => {
    await get(`/calificar/${TOKEN}`);
    await get(`/calificar/${TOKEN}/otra`);
    expect(logs.map((line) => JSON.parse(line).route)).toEqual(['/calificar/:token', null]);
    expect(logs.join('')).not.toContain(TOKEN);
  });
});

describe('sin la web construida', () => {
  it('no hay qué servir', () => {
    expect(readWeb(join(folder, 'no-existe'))).toBeNull();
  });
});
