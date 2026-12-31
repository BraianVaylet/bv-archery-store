import { createHash } from 'node:crypto';
import { LIMITS } from '@bas/shared';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.ts';
import { createLogger } from '../infra/logger.ts';
import { sessionCookie } from '../middleware/session.ts';
import { createServices } from '../services/index.ts';
import type { Sessions } from '../services/sessions.ts';
import { createTestDb, type TestDb } from '../test/db.ts';
import { createUser } from '../test/factories.ts';

const APP_URL = 'https://ejemplo.test';

let db: TestDb;
let transactions: number;
let logs: string[];
let app: ReturnType<typeof createApp>;
let sessions: Sessions;
let user: string;

beforeAll(async () => {
  db = await createTestDb();
});
afterAll(() => db.close());

beforeEach(async () => {
  await db.admin.query('delete from app.sessions');
  user = await createUser(db);
  transactions = 0;
  logs = [];
  const counted = {
    transaction: ((run) => {
      transactions++;
      return db.transaction(run);
    }) as TestDb['transaction'],
  };
  const services = createServices(counted);
  sessions = services.sessions;
  const logger = createLogger('info', (line) => logs.push(line));
  app = createApp({
    appUrl: APP_URL,
    logger,
    web: null,
    clientIp: { header: 'X-Real-IP', hashSecret: 'prueba' },
    services,
  });
  app.get('/api/prueba/ingresar', async (c) => {
    sessionCookie.write(c, await sessions.open(user));
    return c.body(null, 204);
  });
  app.get('/api/my/prueba', (c) => c.json({ ok: true }));
});

const get = (path: string, token?: string) =>
  app.request(path, token ? { headers: { Cookie: `__Host-bas_session=${token}` } } : {});
const logout = (token?: string, headers: Record<string, string> = { Origin: APP_URL }) =>
  app.request('/api/auth/logout', {
    method: 'POST',
    headers: { ...headers, ...(token && { Cookie: `__Host-bas_session=${token}` }) },
  });
const whoIs = async (token?: string) => (await get('/api/session', token)).json();

/** Mueve la sesión hacia atrás en el tiempo. */
const age = (createdDays: number, idleDays: number) =>
  db.admin.query(
    `update app.sessions set
       expires_at = expires_at - make_interval(secs => $1),
       last_seen_at = last_seen_at - make_interval(secs => $2)`,
    [createdDays * 86_400, idleDays * 86_400],
  );

/** `{ value, attributes }` de la única cookie de la respuesta. */
function cookieOf(response: Response) {
  const cookies = response.headers.getSetCookie();
  expect(cookies).toHaveLength(1);
  const [pair = '', ...attributes] = (cookies[0] ?? '').split('; ');
  const [name, value = ''] = pair.split('=');
  return { name, value, attributes: attributes.sort() };
}

describe('la cookie', () => {
  it('lleva 32 bytes al azar, y solo la ve el servidor por HTTPS', async () => {
    const first = cookieOf(await get('/api/prueba/ingresar'));
    expect(first.name).toBe('__Host-bas_session');
    expect(Buffer.from(first.value, 'base64url')).toHaveLength(32);
    // Sin `Domain`: el prefijo `__Host-` lo prohíbe.
    expect(first.attributes).toEqual([
      'HttpOnly',
      `Max-Age=${LIMITS.session.maxDays * 86_400}`,
      'Path=/',
      'SameSite=Lax',
      'Secure',
    ]);
    expect(cookieOf(await get('/api/prueba/ingresar')).value).not.toBe(first.value);
  });

  it('la base solo guarda su SHA-256', async () => {
    const token = await sessions.open(user);
    const { rows } = await db.admin.query<{ hash: string; row: string }>(
      `select encode(id_hash, 'hex') as hash, s::text as row from app.sessions s`,
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]?.hash).toBe(createHash('sha256').update(token).digest('hex'));
    expect(rows[0]?.row).not.toContain(token);
    expect(rows[0]?.row).not.toContain(Buffer.from(token, 'base64url').toString('hex'));
  });

  it('no aparece en los logs', async () => {
    const token = await sessions.open(user);
    await get('/api/session', token);
    await logout(token);
    expect(logs.length).toBeGreaterThan(1);
    expect(logs.join()).not.toContain(token);
  });
});

describe('GET /api/session', () => {
  it('sin cookie no hay usuario, y no se consulta la base', async () => {
    const response = await get('/api/session');
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(await response.json()).toEqual({ user: null });
    expect(transactions).toBe(0);
  });

  it('con sesión devuelve solo id, nombre y correo', async () => {
    const token = await sessions.open(user);
    expect(await whoIs(token)).toEqual({
      user: {
        id: user,
        displayName: 'Ana Prueba',
        email: expect.stringMatching(/@ejemplo\.test$/),
      },
    });
  });

  it.each(['x', 'a'.repeat(42), 'a'.repeat(44), "' or 1=1 --", '%00', 'á'.repeat(43)])(
    'una cookie con otra forma no llega a la base: %j',
    async (token) => {
      expect(await whoIs(encodeURIComponent(token))).toEqual({ user: null });
      expect(transactions).toBe(0);
    },
  );

  it('una cookie inventada con la forma correcta no es de nadie', async () => {
    await sessions.open(user);
    expect(await whoIs('a'.repeat(43))).toEqual({ user: null });
  });

  it('el hash guardado no sirve para ingresar', async () => {
    const token = await sessions.open(user);
    const hash = createHash('sha256').update(token).digest('base64url');
    expect(await whoIs(hash)).toEqual({ user: null });
  });
});

describe('CTA-A11: cuánto dura', () => {
  const { idleDays, maxDays } = LIMITS.session;
  const aMinute = 1 / 1440;

  it('vence a los 30 días sin uso', async () => {
    const token = await sessions.open(user);
    await age(idleDays - aMinute, idleDays - aMinute);
    expect(await whoIs(token)).toMatchObject({ user: { id: user } });
    // Ese uso la renovó.
    await age(1, 1);
    expect(await whoIs(token)).toMatchObject({ user: { id: user } });
    await age(idleDays, idleDays);
    expect(await whoIs(token)).toEqual({ user: null });
  });

  it('vence a los 90 días aunque se use siempre', async () => {
    const token = await sessions.open(user);
    await age(maxDays - aMinute, 0);
    expect(await whoIs(token)).toMatchObject({ user: { id: user } });
    await age(aMinute, 0);
    expect(await whoIs(token)).toEqual({ user: null });
  });
});

describe('CTA-A16: POST /api/auth/logout', () => {
  it('la cierra en el servidor: la misma cookie ya no sirve', async () => {
    const token = await sessions.open(user);
    const other = await sessions.open(user);
    const response = await logout(token);
    expect(response.status).toBe(204);
    expect(await whoIs(token)).toEqual({ user: null });
    // La de otro dispositivo sigue abierta.
    expect(await whoIs(other)).toMatchObject({ user: { id: user } });
  });

  it('borra la cookie, con los atributos que el navegador exige para aceptarlo', async () => {
    const { name, value, attributes } = cookieOf(await logout(await sessions.open(user)));
    expect([name, value]).toEqual(['__Host-bas_session', '']);
    expect(attributes).toEqual(expect.arrayContaining(['Max-Age=0', 'Path=/', 'Secure']));
  });

  it('sin sesión responde igual', async () => {
    expect((await logout()).status).toBe(204);
  });

  it('desde otro sitio no cierra nada', async () => {
    const token = await sessions.open(user);
    expect((await logout(token, { Origin: 'https://otro.test' })).status).toBe(403);
    expect(await whoIs(token)).toMatchObject({ user: { id: user } });
  });
});

describe('cerrar todas', () => {
  it('cierra las de esa persona y no las de otra', async () => {
    const other = await createUser(db);
    const [mine, alsoMine, theirs] = [
      await sessions.open(user),
      await sessions.open(user),
      await sessions.open(other),
    ];
    await sessions.closeAll(user);
    expect(await whoIs(mine)).toEqual({ user: null });
    expect(await whoIs(alsoMine)).toEqual({ user: null });
    expect(await whoIs(theirs)).toMatchObject({ user: { id: other } });
  });
});

describe('/api/my/*', () => {
  it('sin sesión da 401, exista o no la ruta', async () => {
    for (const path of ['/api/my/prueba', '/api/my/no-existe']) {
      const response = await get(path);
      expect(response.status).toBe(401);
      expect(await response.json()).toMatchObject({ error: { code: 'UNAUTHENTICATED' } });
    }
  });

  it('con sesión pasa', async () => {
    const token = await sessions.open(user);
    expect((await get('/api/my/prueba', token)).status).toBe(200);
    expect((await get('/api/my/no-existe', token)).status).toBe(404);
  });
});
