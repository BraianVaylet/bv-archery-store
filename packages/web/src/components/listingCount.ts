import { formatNumber } from '@bas/shared';

/** EXP-A3 */
export const listingCount = (total: number): string =>
  total === 1 ? '1 publicación' : `${formatNumber(total)} publicaciones`;
