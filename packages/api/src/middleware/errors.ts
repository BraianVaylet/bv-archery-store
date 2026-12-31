import { AppError, ERRORS, type ErrorCode } from '@bas/shared';
import type { ErrorHandler, NotFoundHandler } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import { RateLimited } from '../infra/limiter.ts';
import type { Logger } from '../infra/logger.ts';
import type { AppEnv } from './context.ts';

const isErrorCode = (value: string): value is ErrorCode => Object.hasOwn(ERRORS, value);

/** `app.fail(código)` en la base sale con SQLSTATE `BAS01` y el código como mensaje. */
function toAppError(error: Error): AppError | null {
  if (error instanceof AppError) return error;
  const isFromDatabase = 'code' in error && error.code === 'BAS01';
  return isFromDatabase && isErrorCode(error.message) ? new AppError(error.message) : null;
}

export const handleError =
  (logger: Logger): ErrorHandler<AppEnv> =>
  (error, c) => {
    const requestId = c.get('requestId');
    const known = toAppError(error);
    const { code, fields } = known ?? new AppError('INTERNAL');
    const status = ERRORS[code].status as ContentfulStatusCode;
    if (status >= 500) logger.error({ err: error, requestId }, 'el pedido falló');
    if (error instanceof RateLimited) c.header('Retry-After', String(error.retryAfterSeconds));
    return c.json({ error: { code, ...(fields && { fields }), requestId } }, status);
  };

export const handleNotFound: NotFoundHandler<AppEnv> = () => {
  throw new AppError('NOT_FOUND');
};
