import { session } from '@bas/shared/schemas';
import { Hono } from 'hono';
import type { AppEnv } from '../middleware/context.ts';
import { readSession, sessionCookie } from '../middleware/session.ts';
import type { Sessions } from '../services/sessions.ts';

export const sessionRoutes = (sessions: Sessions) =>
  new Hono<AppEnv>()
    // No borra la cookie si venció: otra pestaña pudo haber ingresado mientras tanto.
    .get('/session', readSession(sessions), (c) =>
      c.json(session.parse({ user: c.get('user') ?? null })),
    )
    .post('/auth/logout', async (c) => {
      const token = sessionCookie.read(c);
      if (token) await sessions.close(token);
      sessionCookie.clear(c);
      return c.body(null, 204);
    });
