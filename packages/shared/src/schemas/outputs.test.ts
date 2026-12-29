import { describe, expect, it } from 'vitest';
import * as mine from './mine.ts';
import * as publicOutputs from './public.ts';
import { z } from './zod.ts';

const schemasOf = (module: object) =>
  Object.entries(module).filter(
    (entry): entry is [string, z.ZodType] => entry[1] instanceof z.ZodType,
  );

/** Todos los nombres de campo de un esquema, a cualquier profundidad. */
function fieldsOf(node: unknown): string[] {
  if (typeof node !== 'object' || node === null) return [];
  const own = 'properties' in node ? Object.keys(node.properties as object) : [];
  return [...own, ...Object.values(node).flatMap(fieldsOf)];
}

const PRIVATE = /phone|cel|contact|whats|mail|hidden|storage|key|token|password|session/i;

describe('DET-A6, PER-A7: las respuestas públicas', () => {
  const schemas = schemasOf(publicOutputs);

  it('se revisan todas', () => {
    expect(schemas.length).toBeGreaterThanOrEqual(8);
  });

  it.each(schemas)('%s no tiene dónde poner un dato privado', (_, schema) => {
    const fields = fieldsOf(z.toJSONSchema(schema));
    expect(fields.length).toBeGreaterThan(0);
    expect(fields.filter((field) => PRIVATE.test(field))).toEqual([]);
  });
});

const photo = { id: '3f0b8a52-6d0c-4c1e-9b1f-0c7f5a2e1d01', width: 800, height: 600 };
const card = {
  shortId: 'aB3dE6gH9j',
  title: 'Mira Shibuya',
  price: { amount: 285_000, currency: 'ARS' },
  condition: 'used',
  province: 'B',
  city: 'Bahía Blanca',
  cover: photo,
  publishedAt: '2026-06-15T12:00:00.000Z',
};

describe('una respuesta solo deja pasar lo que está en el contrato', () => {
  it('un celular que se coló desde la base se descarta', () => {
    const leaked = { ...card, phone: '+5492914567890', cover: { ...photo, storageKey: 'x/y' } };
    const page = { items: [leaked], nextCursor: null, total: 1, otherCurrencyTotal: 0 };
    expect(publicOutputs.listingPage.parse(page)).toEqual({ ...page, items: [card] });
  });

  it('una eliminada no se puede mostrar', () => {
    const status = publicOutputs.listingDetail.shape.status;
    expect(status.safeParse('sold').success).toBe(true);
    expect(status.safeParse('deleted').success).toBe(false);
  });

  it('PER-A6: sin calificaciones, el promedio es nulo', () => {
    const stats = {
      average: null,
      ratings: 0,
      byScore: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
      sales: 0,
      listings: 2,
    };
    expect(publicOutputs.sellerStats.parse(stats)).toEqual(stats);
    expect(publicOutputs.sellerStats.safeParse({ ...stats, byScore: { 1: 0 } }).success).toBe(
      false,
    );
  });

  it('PUB-A11: el celular propio solo sale por las respuestas del dueño', () => {
    expect(mine.myContact.parse({ phone: '+5492914567890' })).toEqual({ phone: '+5492914567890' });
    expect(mine.myContact.parse({ phone: null })).toEqual({ phone: null });
    expect(fieldsOf(z.toJSONSchema(mine.myListings)).filter((f) => /phone/.test(f))).toEqual([]);
  });

  it('MIS-A2: una vendida dice si la calificaron y con cuánto', () => {
    const { rating } = mine.myListings.shape.items.element.shape;
    expect(rating.parse({ state: 'rated', score: 5 })).toEqual({ state: 'rated', score: 5 });
    expect(rating.parse({ state: 'pending' })).toEqual({ state: 'pending' });
    expect(rating.safeParse({ state: 'rated' }).success).toBe(false);
    expect(rating.parse(null)).toBeNull();
  });
});
