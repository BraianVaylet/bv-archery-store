const ONE_DECIMAL = new Intl.NumberFormat('es-AR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/** `4,9`. Siempre con un decimal. */
export const formatAverage = (average: number): string => ONE_DECIMAL.format(average);
