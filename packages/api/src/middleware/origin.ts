import { AppError } from '@bas/shared';
import { createMiddleware } from 'hono/factory';

const READS = ['GET', 'HEAD', 'OPTIONS'];

/**
 * Todo lo que modifica tiene que venir de la app. Junto con `SameSite=Lax` es la protección
 * contra CSRF. Un pedido sin `Origin` también se rechaza: los navegadores siempre lo mandan.
 */
export const requireOrigin = (appUrl: string) =>
  createMiddleware(async (c, next) => {
    if (!READS.includes(c.req.method) && c.req.header('Origin') !== appUrl) {
      throw new AppError('BAD_ORIGIN');
    }
    await next();
  });
