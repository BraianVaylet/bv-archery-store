import { describe, expect, it } from 'vitest';
import { CATEGORIES, codesOf, PROVINCES } from './catalog.ts';

describe('provincias', () => {
  it('PUB-A9: son las 23 y CABA, con la letra ISO 3166-2:AR', () => {
    const codes = codesOf(PROVINCES);
    expect(codes).toHaveLength(24);
    expect(codes.every((code) => /^[A-HJ-NP-Z]$/.test(code))).toBe(true);
    expect(PROVINCES).toMatchObject({
      B: 'Buenos Aires',
      C: 'CABA',
      X: 'Córdoba',
      V: 'Tierra del Fuego',
    });
  });

  it('están en orden alfabético, como se muestran', () => {
    const labels = Object.values(PROVINCES);
    expect(labels).toEqual([...labels].sort(new Intl.Collator('es-AR').compare));
  });
});

describe('codesOf', () => {
  it('devuelve los códigos en el orden en que se muestran', () => {
    const codes = codesOf(CATEGORIES);
    expect(codes[0]).toBe('bows');
    expect(codes.at(-1)).toBe('other');
  });
});
