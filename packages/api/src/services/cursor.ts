import { AppError } from '@bas/shared';
import type { Position } from '../repositories/listings.ts';

const CURSOR =
  /^(?<order>[a-z_]+)\.(?<key>\d{1,16})\.(?<id>[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/;

export const encodeCursor = (order: string, { key, id }: Position) =>
  Buffer.from(`${order}.${key}.${id}`).toString('base64url');

/** Uno dañado o de otro orden es un error: empezar de nuevo repetiría lo que ya se vio. */
export function decodeCursor(order: string, cursor: string): Position {
  const { groups } = Buffer.from(cursor, 'base64url').toString().match(CURSOR) ?? {};
  if (!groups?.key || !groups.id || groups.order !== order) throw new AppError('VALIDATION');
  return { key: groups.key, id: groups.id };
}
