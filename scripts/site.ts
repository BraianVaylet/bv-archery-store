import { SECURITY_HEADERS } from '../packages/api/src/middleware/headers.ts';

/**
 * Mira la app desde afuera, como la ve un navegador: el contenedor en CI y la dirección pública
 * después de publicar. Un proxy en el camino puede cambiar lo que los tests ya comprobaron.
 */

interface Expected {
  method?: string;
  status: number;
  type: string;
  cacheControl: string;
}

const PAGE = { type: 'text/html', cacheControl: 'no-cache' };
const JSON_ONLY = { type: 'application/json', cacheControl: 'no-store' };

export async function checkSite(base: string, request: typeof fetch = fetch): Promise<string[]> {
  const problems: string[] = [];

  async function visit(path: string, { method = 'GET', status, type, cacheControl }: Expected) {
    const response = await request(new URL(path, base), {
      method,
      headers: {
        'Accept-Encoding': 'gzip',
        ...(method !== 'GET' && { Origin: 'https://otro.test' }),
      },
    });
    const report = (problem: string) => problems.push(`${method} ${path}: ${problem}`);
    if (response.status !== status) {
      report(`respondió ${response.status} y se esperaba ${status}`);
      return response;
    }
    const expected = { 'Cache-Control': cacheControl, ...SECURITY_HEADERS };
    for (const [name, value] of Object.entries(expected)) {
      const actual = response.headers.get(name);
      if (actual !== value) report(`${name} ${actual === null ? 'falta' : `dice «${actual}»`}`);
    }
    const actualType = response.headers.get('Content-Type') ?? '';
    if (!actualType.startsWith(type)) report(`es «${actualType}» y se esperaba ${type}`);
    return response;
  }

  await visit('/api/health', { status: 200, ...JSON_ONLY });
  await visit('/api/no-existe', { status: 404, ...JSON_ONLY });
  await visit('/api/no-existe', { method: 'POST', status: 403, ...JSON_ONLY });
  await visit('/no-existe', { status: 404, ...PAGE });

  const html = await (await visit('/', { status: 200, ...PAGE })).text();
  const [, script] = html.match(/<script\b[^>]*\bsrc="([^"]+)"/) ?? [];
  if (!script) return [...problems, 'GET /: no carga ningún script'];
  const response = await visit(script, {
    status: 200,
    type: 'text/javascript',
    cacheControl: 'public, max-age=31536000, immutable',
  });
  if (!response.headers.has('Content-Encoding'))
    problems.push(`GET ${script}: no viaja comprimido`);
  return problems;
}

if (import.meta.main) {
  const [, , base] = process.argv;
  if (!base) throw new Error('Falta la dirección: pnpm sitio https://…');
  const problems = await checkSite(base);
  for (const problem of problems) console.error(`sitio: ${problem}`);
  if (problems.length > 0) process.exit(1);
  console.log(`sitio: ${base} responde como se espera`);
}
