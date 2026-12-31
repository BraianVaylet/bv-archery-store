import { LIMITS, USAGE } from '@bas/shared';
import type { listingPage } from '@bas/shared/schemas';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.ts';
import { createLogger } from '../infra/logger.ts';
import { createServices } from '../services/index.ts';
import { createTestDb, type TestDb } from '../test/db.ts';
import { createListing, createUser } from '../test/factories.ts';

type Page = ReturnType<typeof listingPage.parse>;
type Options = NonNullable<Parameters<typeof createListing>[1]>;

let db: TestDb;
let app: ReturnType<typeof createApp>;
let sellerId: string;

beforeAll(async () => {
  db = await createTestDb();
});
afterAll(() => db.close());
beforeEach(async () => {
  // Una por test: los límites de uso se cuentan en cada una.
  app = createApp({
    appUrl: 'https://ejemplo.test',
    logger: createLogger('silent'),
    web: null,
    clientIp: { header: 'X-Real-IP', hashSecret: 'prueba' },
    services: createServices(db),
  });
  await db.admin.query('truncate app.profiles cascade');
  sellerId = await createUser(db);
});

const publish = (options: Options = {}) => createListing(db, { sellerId, ...options });
const publishAll = async (all: Options[]) => {
  for (const options of all) await publish(options);
};

const search = async (query = ''): Promise<Page> => {
  const response = await app.request(`/api/listings?${query}`);
  expect(response.status, query).toBe(200);
  return (await response.json()) as Page;
};
const titles = async (query = '') => (await search(query)).items.map(({ title }) => title);
const q = (text: string) => titles(`q=${encodeURIComponent(text)}`);

/** Recorre todas las páginas. `between` corre después de cada una. */
async function readAll(query = '', between: (page: number) => Promise<unknown> = async () => {}) {
  const found: string[] = [];
  let cursor = '';
  for (let page = 1; page <= 10; page++) {
    const { items, nextCursor } = await search(`${query}${cursor}`);
    found.push(...items.map(({ shortId }) => shortId));
    if (!nextCursor) return found;
    cursor = `&cursor=${nextCursor}`;
    await between(page);
  }
  throw new Error('la lista no termina');
}

describe('GET /api/listings', () => {
  it('EXP-A1: las activas, de la más nueva a la más vieja, y solo lo que va en la tarjeta', async () => {
    await publish({ title: 'La más vieja', publishedAt: '2026-01-01T00:00:00Z' });
    const newest = await publish({
      title: 'Mira Shibuya',
      condition: 'used',
      brand: 'Shibuya',
      publishedAt: '2026-02-01T12:30:00.123456Z',
    });
    await publish({ title: 'La vendida', status: 'sold' });
    await publish({ title: 'La borrada', status: 'deleted' });
    await publish({ title: 'La oculta', hidden: true });

    const page = await search();
    expect(page.items.map(({ title }) => title)).toEqual(['Mira Shibuya', 'La más vieja']);
    expect(page).toMatchObject({ total: 2, otherCurrencyTotal: 0, nextCursor: null });
    expect(page.items[0]).toEqual({
      shortId: newest.shortId,
      title: 'Mira Shibuya',
      price: { amount: 1000, currency: 'ARS' },
      condition: 'used',
      province: 'B',
      city: 'Bahía Blanca',
      cover: { id: newest.photoId, width: 800, height: 600 },
      publishedAt: '2026-02-01T12:30:00.123Z',
    });
  });

  it('sin publicaciones, una página vacía', async () => {
    expect(await search()).toEqual({
      items: [],
      nextCursor: null,
      total: 0,
      otherCurrencyTotal: 0,
    });
  });

  describe('EXP-A2: páginas', () => {
    const { pageSize } = LIMITS.search;
    const minute = (n: number) => new Date(Date.UTC(2026, 0, 1, 0, n)).toISOString();

    it('de a 20, sin repetidos ni salteos aunque se publique y se venda en el medio', async () => {
      const published = [];
      for (let n = 0; n < 45; n++) published.push(await publish({ publishedAt: minute(n) }));
      const expected = published.map(({ shortId }) => shortId).reverse();

      const first = await search();
      expect(first.items).toHaveLength(pageSize);
      expect(first.total).toBe(45);

      const found = await readAll('', async (page) => {
        await publish({ publishedAt: minute(100 + page) });
        await db.admin.query(`update app.listings set hidden_at = now() where short_id = $1`, [
          expected[page * pageSize - 1],
        ]);
      });
      expect(found).toEqual(expected);
    });

    it('distingue un microsegundo, y si es el mismo desempata', async () => {
      const times = ['000001', '000002', '000002', '000002', '000003'];
      for (let n = 0; n < 25; n++) {
        await publish({ publishedAt: `2026-01-01T00:00:00.${times[n % 5]}Z` });
      }
      const found = await readAll();
      expect(found).toHaveLength(25);
      expect(new Set(found).size).toBe(25);
    });

    it('justo 20: no ofrece otra página', async () => {
      for (let n = 0; n < pageSize; n++) await publish();
      expect(await search()).toMatchObject({ nextCursor: null, total: pageSize });
    });

    it.each(['price_asc', 'price_desc'])(
      'ordenadas por %s, con precios repetidos',
      async (sort) => {
        for (let n = 0; n < 45; n++) await publish({ amount: 100 + (n % 3) });
        expect(new Set(await readAll(`sort=${sort}`)).size).toBe(45);
      },
    );

    it('un cursor de otro orden o inventado da 400', async () => {
      for (let n = 0; n <= pageSize; n++) await publish();
      const { nextCursor } = await search();
      const encode = (text: string) => Buffer.from(text).toString('base64url');
      const id = '7b0c9a52-3f1e-4c55-9d3e-0a1b2c3d4e5f';
      for (const query of [
        `sort=price_asc&cursor=${nextCursor}`,
        'cursor=abc',
        `cursor=${encode(`recent.1.${id}' or 1=1`)}`,
        `cursor=${encode(`recent.99999999999999999999.${id}`)}`,
        `cursor=${encode('recent.1.no-es-un-id')}`,
      ]) {
        const response = await app.request(`/api/listings?${query}`);
        expect(response.status, query).toBe(400);
      }
    });
  });

  describe('EXP-A4: buscar', () => {
    it.each([
      ['título', { title: 'Estabilización completa' }],
      ['marca', { brand: 'Estabilización SA' }],
      ['modelo', { model: 'Estabilización 30' }],
      ['descripción', { description: 'Va con la estabilización completa' }],
      ['localidad', { city: 'Estabilización' }],
    ])('en %s, sin mirar mayúsculas ni acentos', async (_, options) => {
      const { shortId } = await publish({ title: 'Otra cosa', ...options });
      await publish({ title: 'Nada que ver' });
      for (const text of ['estabilización', 'ESTABILIZACION', 'estabilizacion']) {
        const { items } = await search(`q=${encodeURIComponent(text)}`);
        expect(items.map((item) => item.shortId)).toEqual([shortId]);
      }
    });

    it('tienen que estar todas las palabras, en cualquier campo y orden', async () => {
      await publishAll([
        { title: 'Mira Ultima II', brand: 'Shibuya', city: 'Rosario' },
        { title: 'Mira Achieve', brand: 'Axcel', city: 'Rosario' },
      ]);
      expect(await q('shibuya mira')).toEqual(['Mira Ultima II']);
      expect(await q('mira en rosario')).toEqual(['Mira Achieve', 'Mira Ultima II']);
      expect(await q('mira shibuya mendoza')).toEqual([]);
    });

    it('singular y plural son lo mismo', async () => {
      await publish({ title: '12 flechas de carbono' });
      expect(await q('flecha')).toHaveLength(1);
    });

    it('los símbolos son texto', async () => {
      await publishAll([
        { title: 'Palas 100% carbono' },
        { title: 'Estabilizador', brand: 'Win&Win' },
        { title: "Culatín O'Ring" },
      ]);
      expect(await q('100%')).toEqual(['Palas 100% carbono']);
      expect(await q('win & win')).toEqual(['Estabilizador']);
      expect(await q("o'ring")).toEqual(["Culatín O'Ring"]);
      expect(await q('"palas" !carbono')).toEqual(['Palas 100% carbono']);
      for (const text of ['%', '_', "'", '"', ':*', '&', '\\', '!', '<->', '%%%', '\0']) {
        expect(await q(text === '\0' ? 'x\0y' : text), text).toEqual([]);
      }
    });

    it('80 letras sueltas no cuestan nada raro', async () => {
      await publish();
      const text = [...'abcdefghijklmnopqrstuvwxyz0123456789abcd'].join(' ');
      expect(await q(text)).toEqual([]);
    });

    it('no encuentra por texto una vendida, oculta o borrada', async () => {
      await publishAll([
        { title: 'Mira vendida', status: 'sold' },
        { title: 'Mira oculta', hidden: true },
        { title: 'Mira borrada', status: 'deleted' },
      ]);
      expect(await q('mira')).toEqual([]);
      expect(await q('mirra')).toEqual([]);
    });
  });

  describe('EXP-A5: errores de tipeo', () => {
    it('«Shibuia» encuentra «Shibuya», en la marca o en el título', async () => {
      await publishAll([
        { title: 'Mira Ultima II', brand: 'Shibuya' },
        { title: 'Mira Shibuya' },
        { title: 'Mira Axcel', brand: 'Axcel' },
      ]);
      expect(await q('Shibuia')).toEqual(['Mira Shibuya', 'Mira Ultima II']);
      expect(await q('mira shibuia')).toEqual(['Mira Shibuya', 'Mira Ultima II']);
    });

    it('no en la descripción', async () => {
      await publish({ description: 'Compatible con Shibuya' });
      expect(await q('shibuia')).toEqual([]);
    });

    it('una palabra bien escrita no trae las parecidas', async () => {
      await publishAll([
        { title: 'Arco recurvo' },
        { title: 'Marco para diana' },
        { title: 'Dactilera', brand: 'Cartel' },
        { title: 'Disparador', brand: 'Carter' },
      ]);
      expect(await q('arco')).toEqual(['Arco recurvo']);
      expect(await q('cartel')).toEqual(['Dactilera']);
      expect(await q('carter')).toEqual(['Disparador']);
    });

    it('lo que nadie vende no trae cualquier cosa', async () => {
      await publishAll([
        { title: 'Arco recurvo Hoyt Formula', brand: 'Hoyt' },
        { title: 'Flechas de carbono', brand: 'Easton' },
        { title: 'Dactilera talle M', brand: 'AAE' },
      ]);
      for (const text of ['bicicleta', 'zapatillas', 'guitarra', 'xyz']) {
        expect(await q(text), text).toEqual([]);
      }
    });
  });

  describe('EXP-A7: filtros', () => {
    beforeEach(() =>
      publishAll([
        {
          title: 'Arco zurdo',
          category: 'bows',
          disciplines: ['recurve', 'barebow'],
          condition: 'used',
          hand: 'left',
          brand: 'Hoyt',
          province: 'S',
        },
        {
          title: 'Arco diestro',
          category: 'bows',
          disciplines: ['compound_open'],
          condition: 'new',
          hand: 'right',
          brand: 'Mathews',
          province: 'X',
        },
        {
          title: 'Mira para ambos',
          category: 'sights',
          disciplines: ['recurve'],
          condition: 'like_new',
          hand: 'both',
          brand: 'Shibuya',
          province: 'S',
        },
        { title: 'Sin datos' },
      ]),
    );

    it.each([
      ['category=sights', ['Mira para ambos']],
      ['category=sights&category=bows', ['Mira para ambos', 'Arco diestro', 'Arco zurdo']],
      ['discipline=barebow', ['Arco zurdo']],
      ['discipline=barebow&discipline=compound_open', ['Arco diestro', 'Arco zurdo']],
      ['condition=new&condition=used', ['Arco diestro', 'Arco zurdo']],
      ['brand=Hoyt&brand=Shibuya', ['Mira para ambos', 'Arco zurdo']],
      ['brand=HÓYT', ['Arco zurdo']],
      ['province=S', ['Mira para ambos', 'Arco zurdo']],
      ['province=S&category=bows', ['Arco zurdo']],
      ['province=S&category=bows&condition=new', []],
      ['q=arco&hand=left', ['Arco zurdo']],
    ])('%s', async (query, expected) => {
      const { items, total } = await search(query);
      expect(items.map(({ title }) => title)).toEqual(expected);
      expect(total).toBe(expected.length);
    });

    it('EXP-A8: «Diestro» o «Zurdo» incluye las de «Ambos»', async () => {
      expect(await titles('hand=right')).toEqual(['Mira para ambos', 'Arco diestro']);
      expect(await titles('hand=left')).toEqual(['Mira para ambos', 'Arco zurdo']);
      expect(await titles('hand=both')).toEqual(['Mira para ambos']);
    });

    it('lo inválido o desconocido se ignora', async () => {
      for (const query of ['category=zapatos', 'sort=x', 'min=abc', 'inventado=1', 'q=%E0%A4%A']) {
        const { status } = await app.request(`/api/listings?${query}`);
        expect(status, query).toBe(200);
      }
      expect(await titles('category=zapatos')).toHaveLength(4);
    });
  });

  describe('EXP-A9: precio y moneda', () => {
    beforeEach(() =>
      publishAll([
        { title: 'Pesos 100', amount: 100, category: 'bows' },
        { title: 'Pesos 200', amount: 200 },
        { title: 'Pesos 300', amount: 300 },
        { title: 'Dólares 150', amount: 150, currency: 'USD', category: 'bows' },
        { title: 'Dólares 9000', amount: 9000, currency: 'USD' },
      ]),
    );

    it('un rango fija pesos y dice cuántas quedaron afuera, sin aplicarles el rango', async () => {
      const page = await search('min=100&max=200');
      expect(page.items.map(({ title }) => title)).toEqual(['Pesos 200', 'Pesos 100']);
      expect(page).toMatchObject({ total: 2, otherCurrencyTotal: 2 });
    });

    it('la cuenta de afuera respeta los otros filtros', async () => {
      expect(await search('min=100&category=bows')).toMatchObject({
        total: 1,
        otherCurrencyTotal: 1,
      });
    });

    it('en dólares', async () => {
      expect(await search('currency=USD&max=200')).toMatchObject({
        items: [{ title: 'Dólares 150' }],
        total: 1,
        otherCurrencyTotal: 3,
      });
    });

    it('sin precio ni orden no queda nada afuera', async () => {
      expect(await search()).toMatchObject({ total: 5, otherCurrencyTotal: 0 });
    });

    it('EXP-A15: ordenar por precio también elige moneda', async () => {
      expect(await titles('sort=price_asc')).toEqual(['Pesos 100', 'Pesos 200', 'Pesos 300']);
      expect(await titles('sort=price_desc')).toEqual(['Pesos 300', 'Pesos 200', 'Pesos 100']);
      expect(await search('sort=price_desc&currency=USD')).toMatchObject({
        items: [{ title: 'Dólares 9000' }, { title: 'Dólares 150' }],
        otherCurrencyTotal: 3,
      });
    });
  });
});

describe('límite de uso', () => {
  it('buscar y ver las marcas suman a la misma cuenta, por IP', async () => {
    const statusOf = async (path: string, ip = '203.0.113.7') =>
      (await app.request(path, { headers: { 'X-Real-IP': ip } })).status;
    const [{ max }] = USAGE.search;
    for (let use = 1; use < max; use++) await statusOf('/api/brands');
    expect(await statusOf('/api/listings')).toBe(200);
    expect(await statusOf('/api/listings')).toBe(429);
    expect(await statusOf('/api/brands')).toBe(429);
    expect(await statusOf('/api/listings', '203.0.113.8')).toBe(200);
  });
});

describe('GET /api/brands', () => {
  it('EXP-A10: solo con publicaciones activas, sin duplicar por mayúsculas o acentos', async () => {
    await publishAll([
      { brand: 'Hoyt' },
      { brand: 'HOYT' },
      { brand: 'Hoyt' },
      { brand: 'Árbol' },
      { brand: 'Vendida', status: 'sold' },
      { brand: 'Oculta', hidden: true },
      {},
    ]);
    const response = await app.request('/api/brands');
    expect(await response.json()).toEqual({
      items: [
        { name: 'Árbol', count: 1 },
        { name: 'Hoyt', count: 3 },
      ],
    });
  });
});
