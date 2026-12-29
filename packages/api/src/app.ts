import { Hono } from 'hono';
import type { Logger } from './infra/logger.ts';
import { limitBody } from './middleware/body.ts';
import type { AppEnv } from './middleware/context.ts';
import { handleError, handleNotFound } from './middleware/errors.ts';
import { noStore, securityHeaders } from './middleware/headers.ts';
import { logRequests } from './middleware/log.ts';
import { requireOrigin } from './middleware/origin.ts';
import { readSession, requireUser } from './middleware/session.ts';
import { sessionRoutes } from './routes/session.ts';
import type { Sessions } from './services/sessions.ts';

interface Dependencies {
  appUrl: string;
  logger: Logger;
  sessions: Sessions;
}

export function createApp({ appUrl, logger, sessions }: Dependencies) {
  const app = new Hono<AppEnv>();
  app.onError(handleError(logger));
  app.notFound(handleNotFound);

  app.use(logRequests(logger), securityHeaders, requireOrigin(appUrl));
  app.use('/api/*', noStore, limitBody);
  app.use('/api/my/*', readSession(sessions), requireUser);

  app.get('/api/health', (c) => c.json({ status: 'ok' }));
  app.route('/api', sessionRoutes(sessions));
  return app;
}
