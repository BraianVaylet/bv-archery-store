import { AxeBuilder } from '@axe-core/playwright';
import { test as base, expect } from '@playwright/test';

const ANA = { id: '7b0c9a52-3f1e-4c55-9d3e-0a1b2c3d4e5f', displayName: 'Ana', email: 'ana@a.test' };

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
