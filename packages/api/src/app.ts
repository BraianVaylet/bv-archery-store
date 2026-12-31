import { Hono } from 'hono';
import type { Logger } from './infra/logger.ts';
import { limitBody } from './middleware/body.ts';
import type { AppEnv } from './middleware/context.ts';
import { handleError, handleNotFound } from './middleware/errors.ts';
import { noStore, securityHeaders } from './middleware/headers.ts';
import { logRequests } from './middleware/log.ts';
import { type ClientIp, identifyNetwork } from './middleware/network.ts';
import { requireOrigin } from './middleware/origin.ts';
import { readSession, requireUser } from './middleware/session.ts';
import { type Web, webNotFound, webRoutes } from './pages/web.ts';
import { listingRoutes } from './routes/listings.ts';
import { sessionRoutes } from './routes/session.ts';
import type { Services } from './services/index.ts';

interface Dependencies {
  appUrl: string;
  logger: Logger;
  clientIp: ClientIp;
  services: Services;
  /** Nula en desarrollo, donde la sirve Vite. */
  web: Web | null;
}

export function createApp({ appUrl, logger, clientIp, services, web }: Dependencies) {
  const app = new Hono<AppEnv>();
  app.onError(handleError(logger));
  app.notFound(web ? webNotFound(web) : handleNotFound);

  app.use(logRequests(logger), identifyNetwork(clientIp), securityHeaders, noStore);
  app.use(requireOrigin(appUrl));
  app.use('/api/*', limitBody);
  app.use('/api/my/*', readSession(services.sessions), requireUser);

  app.get('/api/health', (c) => c.json({ status: 'ok' }));
  app.route('/api', sessionRoutes(services.sessions));
  app.route('/api', listingRoutes(services.listings));
  // Al final: `/p/:shortId/:slug?` taparía a `/p/:shortId/whatsapp`.
  if (web) app.route('/', webRoutes(web));
  return app;
}
