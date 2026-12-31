import type { Allowance } from '@bas/shared';
import type { MiddlewareHandler } from 'hono';
import { createLimiter } from '../infra/limiter.ts';
import type { AppEnv } from './context.ts';

/**
 * Frena a una red que se pasa. Las que no se pueden identificar comparten una cuenta: si no,
 * bastaría con esconderse para no tener límite.
 */
export function limitByNetwork(allowances: readonly Allowance[]): MiddlewareHandler<AppEnv> {
  const limiter = createLimiter(allowances);
  return async (c, next) => {
    limiter.use(c.get('ipHash') ?? 'desconocida');
    await next();
  };
}
