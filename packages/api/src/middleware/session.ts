import { AppError, LIMITS } from '@bas/shared';
import type { Context, MiddlewareHandler } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import type { Sessions } from '../services/sessions.ts';
import type { AppEnv } from './context.ts';

const NAME = 'bas_session';
/** `host` agrega el prefijo `__Host-`: el navegador exige `Secure`, `Path=/` y ningún `Domain`. */
const ATTRIBUTES = { prefix: 'host', httpOnly: true, sameSite: 'Lax' } as const;
const MAX_AGE = LIMITS.session.maxDays * 24 * 60 * 60;

export const sessionCookie = {
  read: (c: Context) => getCookie(c, NAME, ATTRIBUTES.prefix),
  write: (c: Context, token: string) =>
    setCookie(c, NAME, token, { ...ATTRIBUTES, maxAge: MAX_AGE }),
  clear: (c: Context) => {
    deleteCookie(c, NAME, ATTRIBUTES);
  },
};

export const readSession =
  (sessions: Sessions): MiddlewareHandler<AppEnv> =>
  async (c, next) => {
    const token = sessionCookie.read(c);
    c.set('user', token ? await sessions.resolve(token) : null);
    await next();
  };

/** Va después de `readSession`. Si falta, nadie pasa. */
export const requireUser: MiddlewareHandler<AppEnv> = async (c, next) => {
  if (!c.get('user')) throw new AppError('UNAUTHENTICATED');
  await next();
};
