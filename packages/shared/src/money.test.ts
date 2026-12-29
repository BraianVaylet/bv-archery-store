import { describe, expect, it } from 'vitest';
import { LIMITS } from './limits.ts';
import { formatPrice, parsePrice } from './money.ts';

describe('FUN-A12: mostrar un precio', () => {
  it.each([
    [285_000, 'ARS', '$ 285.000'],
    [350, 'USD', 'US$ 350'],
    [1, 'ARS', '$ 1'],
    [2000, 'ARS', '$ 2.000'],
    [LIMITS.price.max, 'ARS', '$ 999.999.999'],
  ] as const)('%i %s es %s', (amount, currency, expected) => {
    expect(formatPrice({ amount, currency })).toBe(expected);
  });
});

describe('PUB-A8: leer un precio', () => {
  it.each([
    ['285000', 285_000],
    ['285.000', 285_000],
    ['  285.000 ', 285_000],
    ['1.250.000', 1_250_000],
    ['285.000,00', 285_000],
    ['0', 0],
  ])('%s', (input, amount) => {
    expect(parsePrice(input)).toEqual({ amount, currency: null });
  });

  it.each([
    ['$ 285.000', 285_000, 'ARS'],
    ['$285.000', 285_000, 'ARS'],
    ['ARS 285000', 285_000, 'ARS'],
    ['US$ 350', 350, 'USD'],
    ['U$S 350', 350, 'USD'],
    ['u$d 350', 350, 'USD'],
    ['350 USD', 350, 'USD'],
  ])('%s trae la moneda', (input, amount, currency) => {
    expect(parsePrice(input)).toEqual({ amount, currency });
  });

  it('lo que se muestra se vuelve a leer igual', () => {
    for (const amount of [1, 999, 1000, 285_000, LIMITS.price.max]) {
      for (const currency of ['ARS', 'USD'] as const) {
        expect(parsePrice(formatPrice({ amount, currency }))).toEqual({ amount, currency });
      }
    }
  });

  it.each([
    ['', 'vacío'],
    ['$', 'solo la moneda'],
    ['1.500,50', 'con centavos'],
    ['350.00', 'con punto decimal: leerlo como 35.000 sería cien veces más'],
    ['285,000', 'con coma de miles'],
    ['1.5000', 'miles mal agrupados'],
    ['1e9', 'notación científica'],
    ['-5', 'negativo'],
    ['285 mil', 'con palabras'],
    ['$ 350 USD', 'dos monedas'],
    ['99999999999999999999', 'más grande de lo que un número guarda sin error'],
  ])('rechaza «%s» (%s)', (input) => {
    expect(parsePrice(input)).toBeNull();
  });
});
