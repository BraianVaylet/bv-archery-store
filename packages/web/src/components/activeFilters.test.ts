import { parseSearch } from '@bas/shared';
import { describe, expect, it } from 'vitest';
import { activeFilters } from './activeFilters.ts';

const read = (address: string) => {
  const params = new URLSearchParams(address);
  return parseSearch((name) => params.getAll(name));
};
const labels = (address: string) => activeFilters(read(address)).map(({ label }) => label);

describe('EXP-A13: filtros puestos', () => {
  it('uno por cada valor elegido, en el orden de la pantalla', () => {
    expect(
      labels(
        'province=C&brand=Hoyt&hand=left&condition=used&discipline=barebow&category=bows&category=arrows',
      ),
    ).toEqual(['Arcos', 'Flechas', 'Raso', 'Usado', 'Zurdo', 'CABA', 'Hoyt']);
  });

  it('la búsqueda y el orden no son filtros', () => {
    expect(labels('q=hoyt&sort=price_asc')).toEqual([]);
  });

  it.each([
    ['min=100000', ['Desde $ 100.000']],
    ['max=500&currency=USD', ['Hasta US$ 500']],
    ['min=100&max=500&currency=USD', ['US$ 100 a US$ 500']],
    ['currency=USD', ['En dólares']],
    ['currency=ARS', ['En pesos']],
    ['currency=USD&sort=price_asc', ['En dólares']],
  ])('el precio cuenta como uno: %s', (address, expected) => {
    expect(labels(address)).toEqual(expected);
  });

  it('cada uno sabe cómo quitarse sin tocar los demás', () => {
    const search = read('category=bows&category=arrows&min=5&currency=USD');
    expect(activeFilters(search).map(({ without }) => without)).toEqual([
      { category: ['arrows'] },
      { category: ['bows'] },
      { currency: null, min: null, max: null },
    ]);
  });
});
