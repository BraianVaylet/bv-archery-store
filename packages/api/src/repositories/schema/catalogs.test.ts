import {
  CATEGORIES,
  CONDITIONS,
  CURRENCIES,
  codesOf,
  DISCIPLINES,
  HANDS,
  LIMITS,
  LISTING_STATUSES,
  PROVINCES,
  SCORES,
} from '@bas/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestDb, type TestDb } from '../../test/db.ts';

let db: TestDb;
beforeAll(async () => {
  db = await createTestDb();
});
afterAll(() => db.close());

/** El texto del único `check` que usa solo esa columna. */
async function checkOf(table: string, column: string): Promise<string> {
  const { rows } = await db.admin.query<{ definition: string }>(
    `select pg_get_constraintdef(c.oid) as definition
     from pg_constraint c
     join pg_attribute a on a.attrelid = c.conrelid and c.conkey = array[a.attnum]
     where c.contype = 'c' and c.conrelid = ('app.' || $1)::regclass and a.attname = $2`,
    [table, column],
  );
  expect(rows, `${table}.${column}`).toHaveLength(1);
  return rows[0]?.definition ?? '';
}

const textsIn = (check: string) => [...check.matchAll(/'([^']+)'::text/g)].map(([, text]) => text);
const numbersIn = (check: string) => (check.match(/\b\d+\b/g) ?? []).map(Number);

describe('la base acepta los mismos valores que @bas/shared', () => {
  it.each([
    ['category', codesOf(CATEGORIES)],
    ['disciplines', codesOf(DISCIPLINES)],
    ['condition', codesOf(CONDITIONS)],
    ['hand', codesOf(HANDS)],
    ['price_currency', [...CURRENCIES]],
    ['status', [...LISTING_STATUSES]],
  ])('listings.%s', async (column, codes) => {
    expect(textsIn(await checkOf('listings', column))).toEqual(codes);
  });

  it('listings.province', async () => {
    const [pattern = ''] = textsIn(await checkOf('listings', 'province'));
    const letters = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].filter((c) => new RegExp(pattern).test(c));
    expect(letters).toEqual([...codesOf(PROVINCES)].sort());
  });

  it.each([
    ['profiles', 'display_name', [LIMITS.displayName.min, LIMITS.displayName.max]],
    ['listings', 'title', [LIMITS.title.min, LIMITS.title.max]],
    ['listings', 'description', [LIMITS.description.min, LIMITS.description.max]],
    ['listings', 'price_amount', [LIMITS.price.min, LIMITS.price.max]],
    ['listings', 'city', [LIMITS.city.min, LIMITS.city.max]],
    ['listings', 'brand', [1, LIMITS.brand.max]],
    ['listings', 'model', [1, LIMITS.model.max]],
    ['listing_photos', 'position', [0, LIMITS.photos.max - 1]],
    ['ratings', 'score', [1, codesOf(SCORES).length]],
    ['ratings', 'comment', [1, LIMITS.rating.commentMax]],
  ])('%s.%s', async (table, column, limits) => {
    expect(numbersIn(await checkOf(table, column))).toEqual(limits);
  });

  it('listings.year, listings.extras y listings.short_id', async () => {
    expect(numbersIn(await checkOf('listings', 'year'))[0]).toBe(LIMITS.year.min);
    expect(numbersIn(await checkOf('listings', 'extras'))).toEqual([LIMITS.extras.max]);
    expect(await checkOf('listings', 'short_id')).toContain(`{${LIMITS.shortId.length}}$`);
  });
});

describe('el bucket de las fotos', () => {
  it('INF-4: es privado, y solo admite lo que genera la API', async () => {
    const { rows } = await db.admin.query('select * from storage.buckets');
    expect(rows).toEqual([
      {
        id: 'photos',
        name: 'photos',
        public: false,
        file_size_limit: LIMITS.photos.maxBytes,
        allowed_mime_types: ['image/webp', 'image/jpeg'],
      },
    ]);
  });
});

describe('fold: comparar sin mayúsculas ni acentos', () => {
  it.each([
    ['Última', 'ultima'],
    ['SEÑUELO', 'senuelo'],
    ['Win&Win', 'win&win'],
  ])('EXP-A4: %s', async (input, expected) => {
    const { rows } = await db.admin.query('select app.fold($1) as folded', [input]);
    expect(rows).toEqual([{ folded: expected }]);
  });
});
