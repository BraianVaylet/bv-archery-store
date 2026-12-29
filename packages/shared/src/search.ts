import {
  CATEGORIES,
  type Category,
  CONDITIONS,
  type Condition,
  CURRENCIES,
  type Currency,
  codesOf,
  DISCIPLINES,
  type Discipline,
  HANDS,
  type Hand,
  PROVINCES,
  type Province,
} from './catalog.ts';
import { LIMITS } from './limits.ts';
import { cleanLine, textLength, truncate } from './text.ts';

export const SORTS = ['recent', 'price_asc', 'price_desc'] as const;
export type Sort = (typeof SORTS)[number];

export interface Search {
  q: string | null;
  category: Category[];
  discipline: Discipline[];
  condition: Condition[];
  hand: Hand[];
  brand: string[];
  province: Province[];
  /** Nunca es nula si hay un rango u orden de precio: dos monedas no se comparan (ADR-010). */
  currency: Currency | null;
  min: number | null;
  max: number | null;
  sort: Sort;
  cursor: string | null;
}

const CURSOR = /^[\w-]{1,200}$/;

const only = <T extends string>(allowed: readonly T[], values: string[]) =>
  allowed.filter((value) => values.includes(value));

const firstPrice = (values: string[]) =>
  values
    .filter((value) => /^\d{1,9}$/.test(value))
    .map(Number)
    .find((value) => value >= LIMITS.price.min) ?? null;

/** El texto buscado como queda en la dirección, o nulo si no hay nada que buscar. */
export const searchText = (typed: string): string | null =>
  truncate(cleanLine(typed), LIMITS.search.queryMax).trim() || null;

/**
 * Lee una búsqueda de la dirección. Sirve igual para el navegador y para la API:
 * `parseSearch((name) => params.getAll(name))`. Lo inválido se ignora, nunca da error.
 */
export function parseSearch(valuesOf: (name: string) => string[]): Search {
  const prices = [firstPrice(valuesOf('min')), firstPrice(valuesOf('max'))] as const;
  const [min, max] =
    prices[0] !== null && prices[1] !== null && prices[0] > prices[1]
      ? [prices[1], prices[0]]
      : prices;
  const sort = SORTS.find((value) => valuesOf('sort').includes(value)) ?? 'recent';
  const currency = CURRENCIES.find((value) => valuesOf('currency').includes(value)) ?? null;
  const comparesPrices = min !== null || max !== null || sort !== 'recent';
  const brands = valuesOf('brand')
    .map(cleanLine)
    .filter((brand) => brand && textLength(brand) <= LIMITS.brand.max);

  return {
    q: searchText(valuesOf('q')[0] ?? ''),
    category: only(codesOf(CATEGORIES), valuesOf('category')),
    discipline: only(codesOf(DISCIPLINES), valuesOf('discipline')),
    condition: only(codesOf(CONDITIONS), valuesOf('condition')),
    hand: only(codesOf(HANDS), valuesOf('hand')),
    brand: [...new Set(brands)],
    province: only(codesOf(PROVINCES), valuesOf('province')),
    currency: currency ?? (comparesPrices ? 'ARS' : null),
    min,
    max,
    sort,
    cursor: valuesOf('cursor').find((value) => CURSOR.test(value)) ?? null,
  };
}

/** Lo contrario de `parseSearch`: pares para `URLSearchParams`, sin lo que no se eligió. */
export const searchEntries = (search: Partial<Search>): [name: string, value: string][] =>
  Object.entries(search).flatMap(([name, value]) =>
    value === null || value === 'recent'
      ? []
      : [value].flat().map((item): [string, string] => [name, String(item)]),
  );
