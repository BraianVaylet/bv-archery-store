import { describe, expect, it } from 'vitest';
import { listingPath } from './paths.ts';

const shortId = 'aB3dE6gH9j';

describe('dirección de una publicación', () => {
  it.each([
    ['Mira Shibuya Última II', '/p/aB3dE6gH9j/mira-shibuya-ultima-ii'],
    ['Arco 68" — 40#', '/p/aB3dE6gH9j/arco-68-40'],
    ['Paño para limpiar señuelos', '/p/aB3dE6gH9j/pano-para-limpiar-senuelos'],
    ['  ¡¡Oferta!!  ', '/p/aB3dE6gH9j/oferta'],
    ['../../admin', '/p/aB3dE6gH9j/admin'],
  ])('%s', (title, expected) => {
    expect(listingPath({ shortId, title })).toBe(expected);
  });

  it.each([['🏹🏹🏹🏹🏹'], ['!!!!!'], ['弓と矢の販売']])(
    '%s: sin letras latinas, va sin slug',
    (title) => {
      expect(listingPath({ shortId, title })).toBe('/p/aB3dE6gH9j');
    },
  );

  it('un título «WhatsApp» no cae en la ruta que redirige al vendedor', () => {
    expect(listingPath({ shortId, title: 'WhatsApp' })).toBe('/p/aB3dE6gH9j');
  });
});
