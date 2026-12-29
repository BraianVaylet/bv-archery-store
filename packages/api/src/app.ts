import { Hono } from 'hono';
import type { Logger } from './infra/logger.ts';
import { limitBody } from './middleware/body.ts';
import type { AppEnv } from './middleware/context.ts';
import { handleError, handleNotFound } from './middleware/errors.ts';
import { noStore, securityHeaders } from './middleware/headers.ts';
import { logRequests } from './middleware/log.ts';
import { requireOrigin } from './middleware/origin.ts';
import { readSession, requireUser } from './middleware/session.ts';
import { listingRoutes } from './routes/listings.ts';
import { sessionRoutes } from './routes/session.ts';
import type { Services } from './services/index.ts';

interface Dependencies {
  appUrl: string;
  logger: Logger;
  services: Services;
}

export function createApp({ appUrl, logger, services }: Dependencies) {
  const app = new Hono<AppEnv>();
  app.onError(handleError(logger));
  app.notFound(handleNotFound);

  app.use(logRequests(logger), securityHeaders, requireOrigin(appUrl));
  app.use('/api/*', noStore, limitBody);
  app.use('/api/my/*', readSession(services.sessions), requireUser);

  app.get('/api/health', (c) => c.json({ status: 'ok' }));
  app.route('/api', sessionRoutes(services.sessions));
  app.route('/api', listingRoutes(services.listings));
  return app;
}
