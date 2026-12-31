import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../packages/api/src/app.ts';
import { createLogger } from '../packages/api/src/infra/logger.ts';
import { readWeb } from '../packages/api/src/pages/web.ts';
import { createServices } from '../packages/api/src/services/index.ts';
import { checkSite } from './site.ts';

const URL_BASE = 'https://ejemplo.test';

let dist: string;
beforeAll(() => {
  dist = mkdtempSync(join(tmpdir(), 'bas-sitio-'));
  mkdirSync(join(dist, 'assets'));
  writeFileSync(
    join(dist, 'index.html'),
    '<script type="module" src="/assets/index-a1.js"></script>',
  );
  writeFileSync(join(dist, 'assets/index-a1.js'), 'console.log(1);'.repeat(100));
});
afterAll(() => rmSync(dist, { recursive: true }));

const start = (folder = dist) =>
  createApp({
    appUrl: URL_BASE,
    logger: createLogger('silent'),
    clientIp: { header: 'X-Real-IP', hashSecret: 'prueba' },
    services: createServices({ transaction: () => Promise.reject(new Error('sin base')) }),
    web: readWeb(folder),
  });

type Change = (response: Response, path: string) => Response | undefined;

/** Pide como `fetch`, que descomprime el cuerpo y deja la cabecera. `change` hace de proxy. */
const check = (change: Change = () => undefined, app = start()) =>
  checkSite(URL_BASE, async (input, init) => {
    const request = new Request(input, init);
    const { body, status, headers } = await app.request(request);
    const isGzip = headers.get('Content-Encoding') === 'gzip';
    const plain = isGzip ? body?.pipeThrough(new DecompressionStream('gzip')) : body;
    const response = new Response(plain, { status, headers });
    return change(response, new URL(request.url).pathname) ?? response;
  });

describe('pnpm sitio', () => {
  it('la app no tiene problemas', async () => {
    expect(await check()).toEqual([]);
  });

  it('nombra la cabecera que falta y dónde', async () => {
    const problems = await check((response, path) => {
      if (path === '/no-existe') response.headers.delete('Content-Security-Policy');
      return undefined;
    });
    expect(problems).toEqual(['GET /no-existe: Content-Security-Policy falta']);
  });

  it('nombra la que un proxy cambió', async () => {
    const problems = await check((response, path) => {
      if (path === '/') response.headers.set('Strict-Transport-Security', 'max-age=60');
      return undefined;
    });
    expect(problems).toEqual(['GET /: Strict-Transport-Security dice «max-age=60»']);
  });

  it('avisa si una dirección inventada responde 200', async () => {
    const problems = await check((response, path) =>
      path === '/no-existe'
        ? new Response(response.body, { headers: response.headers })
        : undefined,
    );
    expect(problems).toEqual(['GET /no-existe: respondió 200 y se esperaba 404']);
  });

  it('avisa si el JavaScript no viaja comprimido', async () => {
    const problems = await check((response, path) => {
      if (path.startsWith('/assets/index')) response.headers.delete('Content-Encoding');
      return undefined;
    });
    expect(problems).toEqual(['GET /assets/index-a1.js: no viaja comprimido']);
  });

  it('sin la web construida, lo dice', async () => {
    const problems = await check(undefined, start('no-existe'));
    expect(problems).toContain('GET /: respondió 404 y se esperaba 200');
  });
});
