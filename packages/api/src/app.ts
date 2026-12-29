import { Hono } from 'hono';
import type { Logger } from './infra/logger.ts';
import { limitBody } from './middleware/body.ts';
import type { AppEnv } from './middleware/context.ts';
import { handleError, handleNotFound } from './middleware/errors.ts';
import { noStore, securityHeaders } from './middleware/headers.ts';
import { logRequests } from './middleware/log.ts';
import { requireOrigin } from './middleware/origin.ts';

interface Dependencies {
  appUrl: string;
  logger: Logger;
}

export function createApp({ appUrl, logger }: Dependencies) {
  const app = new Hono<AppEnv>();
  app.onError(handleError(logger));
  app.notFound(handleNotFound);

  app.use(logRequests(logger), securityHeaders, requireOrigin(appUrl));
  app.use('/api/*', noStore, limitBody);

  app.get('/api/health', (c) => c.json({ status: 'ok' }));
  return app;
}
