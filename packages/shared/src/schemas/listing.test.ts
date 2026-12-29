import { describe, expect, it } from 'vitest';
import { listingInputFor, shortIdParam } from './listing.ts';
import { fieldErrors } from './validation.ts';

const now = new Date('2026-06-15T12:00:00Z');
const PHOTOS = [
  '3f0b8a52-6d0c-4c1e-9b1f-0c7f5a2e1d01',
  '3f0b8a52-6d0c-4c1e-9b1f-0c7f5a2e1d02',
  '3f0b8a52-6d0c-4c1e-9b1f-0c7f5a2e1d03',
  '3f0b8a52-6d0c-4c1e-9b1f-0c7f5a2e1d04',
  '3f0b8a52-6d0c-4c1e-9b1f-0c7f5a2e1d05',
];

const required = {
  photoIds: PHOTOS.slice(0, 2),
  title: 'Mira Shibuya Última',
  description: 'Poco uso.\nCon estuche.',
  price: { amount: 285_000, currency: 'ARS' },
  province: 'B',
  city: 'Bahía Blanca',
  phone: '0291 15 456-7890',
};

const parse = (extra: object = {}) => listingInputFor(now).parse({ ...required, ...extra });
const errorsOf = (extra: object) => {
  const { error } = listingInputFor(now).safeParse({ ...required, ...extra });
  return error ? fieldErrors(error) : {};
};

describe('datos de una publicación', () => {
  it('PUB-A16: alcanza con lo obligatorio', () => {
    expect(parse()).toEqual({
      ...required,
      phone: '+5492914567890',
      category: null,
      disciplines: [],
      condition: null,
      hand: null,
      brand: null,
      model: null,
      year: null,
      extras: [],
    });
  });

  it('acepta todos los opcionales', () => {
    const optional = {
      category: 'sights',
      disciplines: ['compound_open', 'recurve'],
      condition: 'like_new',
      hand: 'both',
      brand: 'Shibuya',
      model: 'Ultima RC II',
      year: 2027,
      extras: [{ name: 'Color', value: 'Negro' }],
    };
    expect(parse(optional)).toMatchObject(optional);
  });

  it.each(Object.keys(required))('%s es obligatorio', (field) => {
    expect(errorsOf({ [field]: undefined })).toEqual({ [field]: 'REQUIRED' });
  });

  it.each([
    [{ photoIds: [] }, { photoIds: 'REQUIRED' }],
    [{ photoIds: PHOTOS }, { photoIds: 'TOO_MANY' }],
    [{ photoIds: [PHOTOS[0], PHOTOS[0]] }, { photoIds: 'INVALID' }],
    [{ photoIds: ['../otra'] }, { 'photoIds.0': 'INVALID' }],
  ])('PUB-A2: %j', (extra, errors) => {
    expect(errorsOf(extra)).toEqual(errors);
  });

  it('PUB-A6: el título va de 5 a 60 caracteres, contados como en la base', () => {
    expect(errorsOf({ title: 'Arco' })).toEqual({ title: 'TOO_SHORT' });
    expect(errorsOf({ title: '🏹🏹🏹' })).toEqual({ title: 'TOO_SHORT' });
    expect(parse({ title: '🏹'.repeat(60) }).title).toBe('🏹'.repeat(60));
    expect(errorsOf({ title: 'x'.repeat(61) })).toEqual({ title: 'TOO_LONG' });
  });

  it.each([
    'Mirá https://otro.test/x',
    'Mira en www.otro',
    'Escribime wa.me/549',
    'Tienda OTRO.COM.AR',
    'ventas@otro.com',
    'ht\u200btp://otro.test',
  ])('un enlace en el título se rechaza: %s', (title) => {
    expect(errorsOf({ title })).toEqual({ title: 'HAS_LINK' });
  });

  it.each(['Arco 68" 40#. Impecable', 'Tubos X10.Nuevos', 'Easton 2.5 c/u', 'Win&Win: todo'])(
    'no confunde con un enlace: %s',
    (title) => {
      expect(parse({ title }).title).toBe(title);
    },
  );

  it('PUB-A7: la descripción respeta los saltos y admite links', () => {
    const description = 'Más fotos en https://otro.test\n\nRetiro en el club.';
    expect(parse({ description }).description).toBe(description);
    expect(errorsOf({ description: 'corta' })).toEqual({ description: 'TOO_SHORT' });
    expect(errorsOf({ description: 'x'.repeat(2001) })).toEqual({ description: 'TOO_LONG' });
  });

  it.each([0, -1, 1.5, 1_000_000_000, '100', null, Number.NaN])(
    'PUB-A8: %j no es un precio',
    (amount) => {
      expect(errorsOf({ price: { amount, currency: 'ARS' } })).toEqual({
        'price.amount': 'INVALID',
      });
    },
  );

  it('PUB-A8: pesos o dólares', () => {
    expect(parse({ price: { amount: 1, currency: 'USD' } }).price.currency).toBe('USD');
    expect(errorsOf({ price: { amount: 1, currency: 'EUR' } })).toEqual({
      'price.currency': 'INVALID',
    });
  });

  it('PUB-A9: provincia de la lista y localidad', () => {
    expect(errorsOf({ province: 'Ñ' })).toEqual({ province: 'INVALID' });
    expect(errorsOf({ city: 'x' })).toEqual({ city: 'TOO_SHORT' });
  });

  it('PUB-A10: el celular se guarda normalizado o se rechaza', () => {
    expect(errorsOf({ phone: '456-7890' })).toEqual({ phone: 'INVALID' });
    expect(errorsOf({ phone: ' ' })).toEqual({ phone: 'REQUIRED' });
  });

  it('PUB-A13: varias disciplinas sin repetir; una sola categoría', () => {
    expect(parse({ disciplines: ['barebow', 'barebow'] }).disciplines).toEqual(['barebow']);
    expect(errorsOf({ disciplines: ['otra'] })).toEqual({ 'disciplines.0': 'INVALID' });
    expect(errorsOf({ category: ['bows'] })).toEqual({ category: 'INVALID' });
  });

  it('PUB-A14: un opcional en blanco queda sin cargar', () => {
    expect(parse({ brand: ' ', model: '', year: null })).toMatchObject({
      brand: null,
      model: null,
      year: null,
    });
    expect(errorsOf({ brand: 'x'.repeat(41) })).toEqual({ brand: 'TOO_LONG' });
    expect(errorsOf({ model: 'x'.repeat(61) })).toEqual({ model: 'TOO_LONG' });
  });

  it.each([1949, 2028, 2020.5, '2020'])('PUB-A14: %j no es un año posible en 2026', (year) => {
    expect(errorsOf({ year })).toEqual({ year: 'INVALID' });
  });

  it('PUB-A14: el año nuevo es el de Argentina', () => {
    const lastHours = new Date('2027-01-01T02:59:00Z');
    expect(listingInputFor(lastHours).safeParse({ ...required, year: 2028 }).success).toBe(false);
    const newYear = new Date('2027-01-01T03:00:00Z');
    expect(listingInputFor(newYear).safeParse({ ...required, year: 2028 }).success).toBe(true);
  });

  it('PUB-A15: hasta 6 datos libres, con nombre y valor', () => {
    const extra = { name: 'Color', value: 'Negro' };
    expect(errorsOf({ extras: Array(7).fill(extra) })).toEqual({ extras: 'TOO_MANY' });
    expect(errorsOf({ extras: [{ ...extra, value: '' }] })).toEqual({
      'extras.0.value': 'REQUIRED',
    });
    expect(errorsOf({ extras: [{ ...extra, name: 'x'.repeat(31) }] })).toEqual({
      'extras.0.name': 'TOO_LONG',
    });
    expect(errorsOf({ extras: [{ ...extra, url: 'x' }] })).toEqual({ 'extras.0.url': 'UNKNOWN' });
  });

  it.each(['sellerId', 'status', 'hiddenAt', 'publishedAt', '__proto__'])(
    'no se puede mandar %s',
    (field) => {
      const body = JSON.parse(`{ "${field}": "x" }`);
      const input = Object.defineProperties(
        { ...required },
        Object.getOwnPropertyDescriptors(body),
      );
      const { success, data } = listingInputFor(now).safeParse(input);
      expect(success && field in (data ?? {}) && data?.[field as never] === 'x').toBe(false);
      if (field !== '__proto__') expect(success).toBe(false);
    },
  );
});

describe('identificador público', () => {
  it.each(['aB3dE6gH9', 'aB3dE6gH9jk', "aB3dE6gH9'", '../../etc/x', 'aB3dE6gH9j\n'])(
    '%j no es válido',
    (value) => {
      expect(shortIdParam.safeParse(value).success).toBe(false);
    },
  );

  it('diez letras o números', () => {
    expect(shortIdParam.parse('aB3dE6gH9j')).toBe('aB3dE6gH9j');
  });
});
