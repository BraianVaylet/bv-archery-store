import { describe, expect, it } from 'vitest';
import { parseSearch, searchEntries, searchText } from './search.ts';

const search = (params: Record<string, string | string[]>) =>
  parseSearch((name) => [params[name] ?? []].flat());

const EMPTY = {
  q: null,
  category: [],
  discipline: [],
  condition: [],
  hand: [],
  brand: [],
  province: [],
  currency: null,
  min: null,
  max: null,
  sort: 'recent',
  cursor: null,
};

describe('leer una búsqueda de la dirección', () => {
  it('EXP-A1: sin parámetros, todo y lo más reciente', () => {
    expect(search({})).toEqual(EMPTY);
  });

  it('EXP-A7: varios valores de un filtro', () => {
    expect(
      search({
        category: ['bows', 'arrows'],
        discipline: 'barebow',
        condition: 'used',
        hand: 'left',
        brand: ['Hoyt', ' Win&Win '],
        province: ['B', 'C'],
      }),
    ).toEqual({
      ...EMPTY,
      category: ['bows', 'arrows'],
      discipline: ['barebow'],
      condition: ['used'],
      hand: ['left'],
      brand: ['Hoyt', 'Win&Win'],
      province: ['B', 'C'],
    });
  });

  it('un valor repetido cuenta una vez', () => {
    expect(search({ category: ['bows', 'bows'], brand: ['Hoyt', 'Hoyt'] })).toMatchObject({
      category: ['bows'],
      brand: ['Hoyt'],
    });
  });

  it.each([
    [{ category: 'zapatos' }],
    [{ category: 'toString' }],
    [{ sort: 'price_amount; drop table' }],
    [{ currency: 'EUR' }],
    [{ min: '-5' }],
    [{ min: '1e9' }],
    [{ min: '0' }],
    [{ max: '1000000000' }],
    [{ max: '10.5' }],
    [{ brand: ['', 'x'.repeat(41)] }],
    [{ cursor: 'con espacios' }],
    [{ cursor: 'x'.repeat(201) }],
    [{ inventado: 'x' }],
  ])('ignora sin error %j', (params) => {
    expect(search(params)).toEqual(EMPTY);
  });

  it('el valor inválido no arrastra a los válidos', () => {
    expect(search({ category: ['zapatos', 'bows'], sort: ['x', 'price_asc'] })).toMatchObject({
      category: ['bows'],
      sort: 'price_asc',
    });
  });

  it('EXP-A9: un rango de precio fija pesos si no se eligió moneda', () => {
    expect(search({ min: '1000' })).toMatchObject({ min: 1000, max: null, currency: 'ARS' });
    expect(search({ max: '900', currency: 'USD' })).toMatchObject({ max: 900, currency: 'USD' });
  });

  it('EXP-A15: ordenar por precio también fija la moneda', () => {
    expect(search({ sort: 'price_desc' })).toMatchObject({ sort: 'price_desc', currency: 'ARS' });
  });

  it('la moneda sola también filtra', () => {
    expect(search({ currency: 'USD' })).toEqual({ ...EMPTY, currency: 'USD' });
  });

  it('«Desde» mayor que «Hasta»: se intercambian', () => {
    expect(search({ min: '500', max: '100' })).toMatchObject({ min: 100, max: 500 });
  });

  it('el texto se recorta a 80 y los símbolos quedan', () => {
    expect(search({ q: `100% "a:b" & 'c'` }).q).toBe(`100% "a:b" & 'c'`);
    expect(search({ q: 'x'.repeat(200) }).q).toBe('x'.repeat(80));
    expect(search({ q: ' \u200b ' }).q).toBeNull();
  });

  it('un cursor válido pasa igual', () => {
    expect(search({ cursor: 'eyJ_-9' }).cursor).toBe('eyJ_-9');
  });
});

describe('escribir una búsqueda en la dirección', () => {
  const roundTrip = (params: Record<string, string | string[]>) => {
    const found = search(params);
    const written = searchEntries(found);
    expect(
      parseSearch((name) => written.filter(([key]) => key === name).map(([, value]) => value)),
    ).toEqual(found);
    return written;
  };

  it('EXP-A14: lo que se escribe se vuelve a leer igual', () => {
    expect(
      roundTrip({
        q: 'mira ñandú & 50%',
        category: ['bows', 'arrows'],
        discipline: 'barebow',
        condition: 'used',
        hand: 'left',
        brand: ['Hoyt', 'Win&Win'],
        province: ['B', 'C'],
        currency: 'USD',
        min: '100',
        max: '900',
        sort: 'price_asc',
        cursor: 'abc-123',
      }),
    ).toEqual([
      ['q', 'mira ñandú & 50%'],
      ['category', 'bows'],
      ['category', 'arrows'],
      ['discipline', 'barebow'],
      ['condition', 'used'],
      ['hand', 'left'],
      ['brand', 'Hoyt'],
      ['brand', 'Win&Win'],
      ['province', 'B'],
      ['province', 'C'],
      ['currency', 'USD'],
      ['min', '100'],
      ['max', '900'],
      ['sort', 'price_asc'],
      ['cursor', 'abc-123'],
    ]);
  });

  it('lo que no se eligió no ocupa lugar', () => {
    expect(roundTrip({})).toEqual([]);
  });

  it('sirve para una parte de la búsqueda', () => {
    expect(searchEntries({ category: ['bows'], q: null })).toEqual([['category', 'bows']]);
  });
});

describe('texto que se busca', () => {
  it.each([
    ['  mira   shibuya ', 'mira shibuya'],
    ['   ', null],
    [`${'x'.repeat(79)} sobra`, 'x'.repeat(79)],
  ])('%j → %j', (typed, expected) => {
    expect(searchText(typed)).toBe(expected);
  });
});
