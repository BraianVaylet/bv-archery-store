import type { Server } from 'node:http';
import { fileURLToPath } from 'node:url';
import { serve } from '@hono/node-server';
import { createApp } from './app.ts';
import { readConfig } from './config.ts';
import { createLogger } from './infra/logger.ts';
import { readWeb } from './pages/web.ts';
import { connectPostgres } from './repositories/postgres.ts';
import { createServices } from './services/index.ts';
import { closeGracefully } from './shutdown.ts';

/** Menos que los 10 segundos que da Railway antes de cortar el proceso: docs/OPERACIONES.md §3. */
const SHUTDOWN_MS = 8000;

const config = readConfig(process.env);
const logger = createLogger(config.logLevel);

// Sin esto, Node imprime el error crudo, sin tachar nada.
process.on('uncaughtException', (err) => {
  logger.fatal({ err }, 'error fuera de un pedido');
  process.exit(1);
});

const db = connectPostgres({
  url: config.databaseUrl,
  caCert: config.databaseCaCert,
  onIdleError: (err) => logger.warn({ err }, 'se cortó una conexión con la base'),
});
const web = readWeb(fileURLToPath(new URL('../../web/dist', import.meta.url)));
const app = createApp({
  appUrl: config.appUrl,
  logger,
  clientIp: { header: config.clientIpHeader, hashSecret: config.ipHashSecret },
  services: createServices(db),
  web,
});
const server = serve({ fetch: app.fetch, port: config.port }, () => {
  logger.info({ port: config.port, web: web !== null }, 'API lista');
}) as Server;

for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  process.once(signal, async () => {
    logger.info({ signal }, 'apagando');
    const finished = await closeGracefully(server, SHUTDOWN_MS);
    if (finished) await db.close();
    process.exit(finished ? 0 : 1);
  });
}
