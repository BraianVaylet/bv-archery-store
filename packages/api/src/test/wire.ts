import { once } from 'node:events';
import { type AddressInfo, createServer, type Socket } from 'node:net';
import { PGlite } from '@electric-sql/pglite';

/**
 * PGlite detrás de un socket, para probar el cliente `pg` de verdad. Tiene una sola sesión: dos
 * conexiones a la vez comparten la transacción.
 */
export async function serveTestPostgres() {
  const pg = await PGlite.create();
  const sockets = new Set<Socket>();
  const server = createServer((socket) => {
    let queue: Promise<unknown> = Promise.resolve();
    sockets.add(socket);
    socket.on('error', () => {});
    socket.on('close', () => {
      sockets.delete(socket);
      // Como Postgres: lo que quedó a medias se deshace.
      queue = queue.then(() => (pg.closed ? undefined : pg.exec('rollback')));
    });
    socket.on('data', (data) => {
      queue = queue.then(async () => {
        const answer = await pg.execProtocolRaw(data);
        if (!socket.destroyed) socket.write(answer);
      });
    });
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address() as AddressInfo;

  return {
    pg,
    url: `postgresql://app_api@127.0.0.1:${port}/postgres`,
    /** Corta las conexiones, como un reinicio de la base. */
    drop() {
      for (const socket of sockets) socket.destroy();
    },
    async close() {
      server.close();
      await pg.close();
    },
  };
}
