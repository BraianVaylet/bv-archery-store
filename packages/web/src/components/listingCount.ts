const NUMBER = new Intl.NumberFormat('es-AR');

/** EXP-A3 */
export const listingCount = (total: number): string =>
  total === 1 ? '1 publicación' : `${NUMBER.format(total)} publicaciones`;
