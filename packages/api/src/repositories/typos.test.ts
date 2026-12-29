import { LIMITS } from '@bas/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestDb, type TestDb } from '../test/db.ts';
import { createListing, createUser } from '../test/factories.ts';

/**
 * La tabla para elegir `LIMITS.search.typoSimilarity`. Medido sobre 30 publicaciones, con 33
 * palabras mal escritas y 20 cosas que nadie vende:
 *
 * | Valor | Encuentra | Publicaciones de más | Trae algo que nadie vende      | Se pierde            |
 * |-------|-----------|----------------------|--------------------------------|----------------------|
 * | 0,35  | 33 de 33  | 6                    | carpa, remera, campera, caña   |                      |
 * | 0,40  | 32 de 33  | 5                    | carpa, remera, campera, caña   | cliquer              |
 * | 0,45  | 27 de 33  | 2                    | carpa, campera                 | hoit, axel, flexas…  |
 * | 0,50  | 26 de 33  | 2                    | carpa, campera                 | fleshas…             |
 * | 0,55  | 22 de 33  | 0                    |                                | eston, matews…       |
 * | 0,60  | 16 de 33  | 0                    |                                | kartel, balija…      |
 *
 * Solo afecta a las palabras que nadie escribió así: «arco» nunca trae «marco».
 */
const CATALOG = [
  { title: 'Mira Ultima II RC', brand: 'Shibuya' },
  { title: 'Mira Achieve XP', brand: 'Axcel' },
  { title: 'Cuerpo Formula Xi', brand: 'Hoyt' },
  { title: 'Doce tubos ACE 570', brand: 'Easton' },
  { title: 'Compuesto V3X', brand: 'Mathews' },
  { title: 'Botón de presión', brand: 'Beiter' },
  { title: 'Contrapesos de acero', brand: 'Spigarelli' },
  { title: 'Flechas de carbono' },
  { title: 'Valija rígida' },
  { title: 'Dactilera talle M' },
  { title: 'Arco recurvo de madera' },
  { title: 'Marco para diana' },
];

let db: TestDb;

beforeAll(async () => {
  db = await createTestDb();
  const sellerId = await createUser(db);
  for (const listing of CATALOG) await createListing(db, { sellerId, ...listing });
  // Las que no están a la venta no aparecen, ni cuentan como «alguien lo escribió así».
  await createListing(db, { sellerId, title: 'Mira shibuia oculta', hidden: true });
  await createListing(db, { sellerId, title: 'Mira shibuia vendida', status: 'sold' });
});
afterAll(() => db.close());

const find = async (word: string) => {
  const { rows } = await db.transaction((tx) =>
    tx.query<{ title: string }>(
      `select title from app.listings
       where id in (select app.search_listings(array[$1], $2::real)) order by title`,
      [word, LIMITS.search.typoSimilarity],
    ),
  );
  return rows.map(({ title }) => title);
};

describe('EXP-A5: el parecido elegido', () => {
  it.each([
    ['shibuia', 'Mira Ultima II RC'],
    ['sibuya', 'Mira Ultima II RC'],
    ['axel', 'Mira Achieve XP'],
    ['hoit', 'Cuerpo Formula Xi'],
    ['eastom', 'Doce tubos ACE 570'],
    ['matews', 'Compuesto V3X'],
    ['baiter', 'Botón de presión'],
    ['espigarelli', 'Contrapesos de acero'],
    ['flexas', 'Flechas de carbono'],
    ['balija', 'Valija rígida'],
    ['dactlera', 'Dactilera talle M'],
    ['recurbo', 'Arco recurvo de madera'],
  ])('«%s» encuentra «%s»', async (word, title) => {
    expect(await find(word)).toContain(title);
  });

  it.each(['bicicleta', 'zapatillas', 'guitarra', 'cuchillo', 'casco', 'binoculares', 'rifle'])(
    '«%s» no trae nada',
    async (word) => {
      expect(await find(word)).toEqual([]);
    },
  );

  it('no devuelve ocultas ni vendidas, ni al dueño ni por su palabra exacta', async () => {
    expect(await find('shibuia')).toEqual(['Mira Ultima II RC']);
    const { rows } = await db.admin.query('select app.search_listings(array[$1], 0.4)', ['oculta']);
    expect(rows).toEqual([]);
  });

  it('una palabra bien escrita no trae las parecidas', async () => {
    expect(await find('arco')).toEqual(['Arco recurvo de madera']);
    expect(await find('mira')).toEqual(['Mira Achieve XP', 'Mira Ultima II RC']);
  });
});
