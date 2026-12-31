import { randomUUID } from 'node:crypto';
import { createMiddleware } from 'hono/factory';
import { matchedRoutes } from 'hono/route';
import type { Logger } from '../infra/logger.ts';
import type { AppEnv } from './context.ts';

/**
 * Una línea por pedido. Lleva el patrón de la ruta y no la dirección: ahí viajan los links de
 * calificación y lo que la gente busca.
 */
export const logRequests = (logger: Logger) =>
  createMiddleware<AppEnv>(async (c, next) => {
    const start = performance.now();
    const requestId = randomUUID().slice(0, 8);
    c.set('requestId', requestId);
    await next();
    const route = matchedRoutes(c).findLast(({ method }) => method !== 'ALL')?.path ?? null;
    const ms = Math.round(performance.now() - start);
    const { method } = c.req;
    const ipHash = c.get('ipHash');
    logger.info({ requestId, method, route, status: c.res.status, ms, ipHash }, 'pedido');
  });
