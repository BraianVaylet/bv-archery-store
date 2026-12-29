import { once } from 'node:events';
import { type AddressInfo, createServer } from 'node:net';
import { rootCertificates } from 'node:tls';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { serveTestPostgres } from '../test/wire.ts';
import { withUser } from './database.ts';
import { connectPostgres } from './postgres.ts';

let server: Awaited<ReturnType<typeof serveTestPostgres>>;
let db: ReturnType<typeof connectPostgres>;

beforeAll(async () => {
  server = await serveTestPostgres();
  await server.pg.exec('create table notes (id int primary key, body bytea)');
  db = connectPostgres({ url: server.url, caCert: null, onIdleError: () => {} });
}, 30_000);
afterAll(async () => {
  await db.close();
  await server.close();
});
beforeEach(() => server.pg.exec('delete from notes'));

const count = async () =>
  (await server.pg.query<{ n: number }>('select count(*)::int as n from notes')).rows[0]?.n;

const errorOf = (promise: Promise<unknown>) =>
  promise.then(
    () => null,
    (error: unknown) => error,
  );

describe('connectPostgres', () => {
  it('confirma lo que hizo, con parámetros y filas', async () => {
    const body = new Uint8Array([0, 39, 255]);
    const result = await db.transaction(async (tx) => {
      const { rowCount } = await tx.query('insert into notes values ($1, $2)', [1, body]);
      const { rows } = await tx.query<{ body: Uint8Array }>('select body from notes');
      return { rowCount, body: rows[0]?.body };
    });
    expect(result.rowCount).toBe(1);
    expect(new Uint8Array(result.body ?? [])).toEqual(body);
    expect(await count()).toBe(1);
  });

  it('si algo falla deshace todo, y la conexión sigue sirviendo', async () => {
    const failure = new Error('no');
    const error = await errorOf(
      db.transaction(async (tx) => {
        await tx.query('insert into notes values (1)');
        throw failure;
      }),
    );
    expect(error).toBe(failure);
    expect(await count()).toBe(0);
    await db.transaction((tx) => tx.query('insert into notes values (2)'));
    expect(await count()).toBe(1);
  });

  it('un error de Postgres que alguien calló no pasa por guardado', async () => {
    const error = await errorOf(
      db.transaction(async (tx) => {
        await tx.query('insert into notes values (1)');
        await tx.query('insert into notes values (1)').catch(() => {});
      }),
    );
    expect(error).toBeInstanceOf(Error);
    expect(await count()).toBe(0);
  });

  it('quién pide dura una transacción: la siguiente en la misma conexión no lo ve', async () => {
    const user = '7b0c9a52-3f1e-4c55-9d3e-0a1b2c3d4e5f';
    const read = "select current_setting('app.user_id', true) as id";
    const inside = await withUser(db, user, (tx) => tx.query<{ id: string }>(read));
    expect(inside.rows[0]?.id).toBe(user);
    const after = await db.transaction((tx) => tx.query<{ id: string }>(read));
    expect(after.rows[0]?.id).toBeFalsy();
  });

  it('si la conexión se corta a mitad de camino falla ese pedido, no el proceso', async () => {
    const error = await errorOf(
      db.transaction(async (tx) => {
        await tx.query('insert into notes values (1)');
        server.drop();
        await tx.query('insert into notes values (2)');
      }),
    );
    expect(error).toBeInstanceOf(Error);
    await db.transaction((tx) => tx.query('insert into notes values (3)'));
    expect(await count()).toBe(1);
  });

  it('con certificado, no sigue si el servidor no cifra', async () => {
    const received: Buffer[] = [];
    // A quien pide cifrar, un Postgres sin TLS le contesta «N».
    const plain = createServer((socket) => {
      socket.on('error', () => {});
      socket.on('data', (data) => {
        received.push(data);
        socket.write('N');
      });
    });
    plain.listen(0, '127.0.0.1');
    await once(plain, 'listening');
    const { port } = plain.address() as AddressInfo;
    const secure = connectPostgres({
      url: `postgresql://app_api:clave@127.0.0.1:${port}/postgres`,
      caCert: rootCertificates[0] ?? '',
      onIdleError: () => {},
    });
    expect(await errorOf(secure.transaction(async () => {}))).toMatchObject({
      code: 'UNAVAILABLE',
    });
    // Solo el pedido de cifrar, que mide 8 bytes: ni el usuario ni la clave.
    expect(Buffer.concat(received)).toHaveLength(8);
    await secure.close();
    plain.close();
  });

  it('sin base responde «no disponible», y guarda la causa para el log', async () => {
    const down = connectPostgres({
      url: 'postgresql://app_api@127.0.0.1:1/postgres',
      caCert: null,
      onIdleError: () => {},
    });
    const error = await errorOf(down.transaction(async () => {}));
    expect(error).toMatchObject({ code: 'UNAVAILABLE', cause: { code: 'ECONNREFUSED' } });
    await down.close();
  });
});
