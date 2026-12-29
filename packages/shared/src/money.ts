import type { Currency } from './catalog.ts';

export interface Price {
  /** Entero: los precios no llevan centavos. */
  amount: number;
  currency: Currency;
}

const SYMBOLS = { ARS: '$', USD: 'US$' } as const satisfies Record<Currency, string>;

/** `always` porque en español el separador se omite por defecto en los números de cuatro cifras. */
const THOUSANDS = new Intl.NumberFormat('es-AR', {
  maximumFractionDigits: 0,
  useGrouping: 'always',
});

/** `1.234`. También para cantidades que no son dinero. */
export const formatNumber = (value: number): string => THOUSANDS.format(value);

/** `$ 285.000`, `US$ 350`. */
export const formatPrice = ({ amount, currency }: Price): string =>
  `${SYMBOLS[currency]} ${formatNumber(amount)}`;

const PRICE =
  /^(?<before>US\$|U\$S|U\$D|USD|ARS|\$)?\s*(?<whole>\d{1,3}(?:\.\d{3})+|\d+)(?:,0{1,2})?\s*(?<after>US\$|U\$S|U\$D|USD|ARS)?$/i;

/**
 * Lee un precio escrito o pegado. Devuelve la moneda si el texto la trae.
 *
 * Ante la duda, `null`: `350.00` puede ser 350 con centavos o un 35.000 mal escrito, y publicar
 * cien veces el precio es peor que pedirlo de nuevo.
 */
export function parsePrice(input: string): { amount: number; currency: Currency | null } | null {
  const { before, whole, after } = input.trim().match(PRICE)?.groups ?? {};
  if (!whole || (before && after)) return null;

  const amount = Number(whole.replaceAll('.', ''));
  if (!Number.isSafeInteger(amount)) return null;

  const mark = (before ?? after)?.toUpperCase();
  if (!mark) return { amount, currency: null };
  return { amount, currency: mark === '$' || mark === 'ARS' ? 'ARS' : 'USD' };
}
