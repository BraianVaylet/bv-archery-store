import { AppError, LIMITS } from '@bas/shared';
import { fieldErrors } from '@bas/shared/schemas';
import type { Context } from 'hono';
import { bodyLimit } from 'hono/body-limit';

const invalid = (): never => {
  throw new AppError('VALIDATION');
};

export const limitBody = bodyLimit({ maxSize: LIMITS.request.maxJsonBytes, onError: invalid });

/** Lo que hace falta de un esquema de `@bas/shared/schemas`. */
interface Schema<T> {
  safeParse(input: unknown): { success: true; data: T } | { success: false; error: ZodError };
}
type ZodError = Parameters<typeof fieldErrors>[0];

/** El cuerpo de un pedido, validado y limpio. Si algo está mal, 400 con los campos. */
export async function readBody<T>(c: Context, schema: Schema<T>): Promise<T> {
  const type = c.req.header('Content-Type')?.split(';')[0]?.trim().toLowerCase();
  if (type !== 'application/json') invalid();
  const body: unknown = await c.req.json().catch(invalid);
  const result = schema.safeParse(body);
  if (!result.success) throw new AppError('VALIDATION', fieldErrors(result.error));
  return result.data;
}
