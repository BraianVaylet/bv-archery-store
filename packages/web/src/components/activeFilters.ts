import {
  CATEGORIES,
  CONDITIONS,
  CURRENCY_NAMES,
  DISCIPLINES,
  formatPrice,
  HANDS,
  PROVINCES,
  type Search,
} from '@bas/shared';

export interface ActiveFilter {
  label: string;
  /** Lo que hay que cambiar para quitarlo. */
  without: Partial<Search>;
}

const NO_PRICE = { currency: null, min: null, max: null } satisfies Partial<Search>;

/** EXP-A13. Deja como están la búsqueda y el orden. */
export const NO_FILTERS = {
  category: [],
  discipline: [],
  condition: [],
  hand: [],
  brand: [],
  province: [],
  ...NO_PRICE,
} satisfies Partial<Search>;

type ListName = 'category' | 'discipline' | 'condition' | 'hand' | 'brand' | 'province';

function priceLabel({ currency, min, max, sort }: Search): string | null {
  if (!currency) return null;
  const price = (amount: number) => formatPrice({ amount, currency });
  if (min !== null && max !== null) return `${price(min)} a ${price(max)}`;
  if (min !== null) return `Desde ${price(min)}`;
  if (max !== null) return `Hasta ${price(max)}`;
  // Ordenar por precio pone pesos aunque nadie los haya elegido.
  if (currency === 'ARS' && sort !== 'recent') return null;
  return `En ${CURRENCY_NAMES[currency]}`;
}

/** Los filtros puestos, uno por valor. El precio con su moneda cuenta como uno. */
export function activeFilters(search: Search): ActiveFilter[] {
  const each = (name: ListName, labels?: Readonly<Record<string, string>>): ActiveFilter[] =>
    search[name].map((value) => ({
      label: labels?.[value] ?? value,
      without: { [name]: search[name].filter((other) => other !== value) },
    }));
  const price = priceLabel(search);

  return [
    ...each('category', CATEGORIES),
    ...each('discipline', DISCIPLINES),
    ...each('condition', CONDITIONS),
    ...(price ? [{ label: price, without: NO_PRICE }] : []),
    ...each('hand', HANDS),
    ...each('province', PROVINCES),
    ...each('brand'),
  ];
}
