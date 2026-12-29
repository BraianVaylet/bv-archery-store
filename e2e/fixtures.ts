import { AxeBuilder } from '@axe-core/playwright';
import { test as base, expect } from '@playwright/test';

const ANA = { id: '7b0c9a52-3f1e-4c55-9d3e-0a1b2c3d4e5f', displayName: 'Ana', email: 'ana@a.test' };

/** Una más que dos páginas: impar, para que haya una destacada. */
export const TOTAL = 41;
const PAGE_SIZE = 20;

const PRICES = [
  { amount: 285_000, currency: 'ARS' },
  { amount: 999_999_999, currency: 'ARS' },
  { amount: 350, currency: 'USD' },
];
const TITLES = [
  'Mira Shibuya Ultima II RC',
  'Flechas',
  'Accesorioparaelarquerosinningunespacioquepermitacortarlo',
  'Estabilización completa Avalon Tec One con extensor, laterales y pesos',
];
const LISTINGS = Array.from({ length: TOTAL }, (_, index) => ({
  shortId: `listing${String(index + 1).padStart(3, '0')}`,
  title: `${TITLES[index % TITLES.length]} ${index + 1}`,
  price: PRICES[index % PRICES.length],
  condition: index % 5 ? 'used' : null,
  province: 'B',
  city: index % 2 ? 'Bahía Blanca' : 'San Fernando del Valle de Catamarca',
  cover: {
    id: `3f1e9a52-7b0c-4c55-9d3e-${String(index).padStart(12, '0')}`,
    width: 1600,
    height: 1200,
  },
  publishedAt: '2026-12-01T12:00:00.000Z',
}));

const PHOTO =
  '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1200"><rect width="1600" height="1200" fill="#7fd9ee"/><circle cx="800" cy="600" r="400" fill="#0f1d24"/></svg>';

/** «zapatos» no encuentra nada. */
function listingPage(params: URLSearchParams) {
  const found = params.get('q') === 'zapatos' ? [] : LISTINGS;
  const from = Number(params.get('cursor') ?? 0);
  const next = from + PAGE_SIZE;
  return {
    items: found.slice(from, next),
    nextCursor: next < found.length ? String(next) : null,
    total: found.length,
    otherCurrencyTotal: 0,
  };
}

interface Fixtures {
  /** Con quién se abre la página. */
  user: typeof ANA | null;
  /** Falla si axe encuentra algo, contraste incluido. */
  expectAccessible: () => Promise<void>;
  /** FUN-A14 */
  expectNoSidewaysScroll: () => Promise<void>;
}

export const signedIn = { user: ANA };

export const test = base.extend<Fixtures>({
  user: [null, { option: true }],

  page: async ({ page, user }, use) => {
    await page.route('**/api/session', (route) => route.fulfill({ json: { user } }));
    // Por ruta exacta: con comodines entraría también el módulo `src/api/listings.ts` de Vite.
    await page.route(
      ({ pathname }) => pathname === '/api/listings',
      (route) => route.fulfill({ json: listingPage(new URL(route.request().url()).searchParams) }),
    );
    await page.route('**/media/**', (route) =>
      route.fulfill({ contentType: 'image/svg+xml', body: PHOTO }),
    );
    await use(page);
  },

  expectAccessible: async ({ page }, use) => {
    await use(async () => {
      const { violations } = await new AxeBuilder({ page }).analyze();
      const found = violations.flatMap(({ id, nodes }) =>
        nodes.map(({ html, failureSummary }) => `${id}: ${html}\n${failureSummary}`),
      );
      expect(found).toEqual([]);
    });
  },

  expectNoSidewaysScroll: async ({ page }, use) => {
    await use(async () => {
      const { scrollWidth, clientWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
    });
  },
});

export { expect };
