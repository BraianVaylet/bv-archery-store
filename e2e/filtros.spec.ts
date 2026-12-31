import type { Page } from '@playwright/test';
import { expect, TOTAL, test } from './fixtures.ts';

/** Las que contesta la API de mentira: usadas, en pesos y en dólares. */
const USED = 32;
const IN_PESOS = 28;
const IN_DOLLARS = 13;

const results = (page: Page) => page.getByRole('region', { name: 'Publicaciones' });
const openFilters = (page: Page) =>
  page.getByRole('link', { name: /^Filtrar publicaciones/ }).click();

test.describe('en el celular', () => {
  test.skip(({ isMobile }) => !isMobile);

  test('EXP-A11, A13: elegir, ver la cuenta, aplicar y volver', async ({ page }) => {
    await page.goto('/?q=hoyt');
    const link = page.getByRole('link', { name: 'Filtrar publicaciones' });
    const box = await link.boundingBox();
    expect(Math.min(box?.width ?? 0, box?.height ?? 0)).toBeGreaterThanOrEqual(44);
    await link.click();
    await expect(page.getByRole('heading', { level: 1, name: 'Filtros' })).toBeFocused();
    await expect(page.getByRole('navigation')).toHaveCount(0);

    await page.getByRole('button', { name: 'Usado' }).click();
    await page.getByRole('button', { name: `Ver ${USED} publicaciones` }).click();
    await expect(page).toHaveURL('/?q=hoyt&condition=used');
    await expect(page.getByRole('heading', { name: `${USED} publicaciones` })).toBeVisible();
    await expect(
      page.getByRole('link', { name: 'Filtrar publicaciones, 1 filtro puesto' }),
    ).toHaveText('1');

    await page.goBack();
    await expect(page).toHaveURL('/?q=hoyt');
    await expect(page.getByRole('heading', { name: `${TOTAL} publicaciones` })).toBeVisible();
  });

  test('cerrar vuelve al mismo punto de la lista, sin lo elegido', async ({ page }) => {
    await page.goto('/');
    await expect(results(page).getByRole('listitem')).toHaveCount(20);
    await openFilters(page);
    await page.getByRole('button', { name: 'Usado' }).click();
    await page.getByRole('button', { name: 'Cerrar filtros' }).click();
    await expect(page).toHaveURL('/');
    await expect(page.getByRole('heading', { name: `${TOTAL} publicaciones` })).toBeVisible();
  });

  test('el precio recién escrito no se pierde al tocar otra cosa enseguida', async ({ page }) => {
    await page.goto('/filtros');
    await expect(page.getByRole('button', { name: `Ver ${TOTAL} publicaciones` })).toBeVisible();
    await page.getByRole('textbox', { name: 'Desde' }).fill('100000');
    await page.getByRole('button', { name: 'Usado' }).tap();
    await expect(page).toHaveURL(/\?(?=.*min=100000)(?=.*condition=used)/);
    await expect(page.getByRole('textbox', { name: 'Desde' })).toHaveValue('100.000');

    await page.getByRole('textbox', { name: 'Hasta' }).fill('500000');
    await page.getByRole('button', { name: /^Ver \d+ publicaciones$/ }).tap();
    await expect(page).toHaveURL(/5173\/\?(?=.*min=100000)(?=.*condition=used)(?=.*max=500000)/);
  });

  test('FUN-A15: con teclado, el pie fijo nunca tapa lo que tiene el foco', async ({ page }) => {
    await page.goto('/filtros');
    await expect(page.getByRole('group', { name: 'Marca' })).toBeVisible();
    const apply = page.getByRole('button', { name: /^Ver \d+ publicaciones$/ });
    const footer = await apply.boundingBox();
    if (!footer) throw new Error('sin pie');
    const controls = await page.getByRole('main').locator('button, input').count();
    const covered: (string | null)[] = [];
    for (let step = 0; step < controls + 2; step++) {
      await page.keyboard.press('Tab');
      const focused = page.locator(':focus');
      if (await apply.evaluate((button) => button === document.activeElement)) break;
      const box = await focused.boundingBox();
      if (box && box.y + box.height > footer.y - 13) covered.push(await focused.textContent());
    }
    expect(covered).toEqual([]);
    await expect(apply).toBeFocused();
  });

  test('el final de la pantalla se puede leer por encima del pie', async ({ page }) => {
    await page.goto('/filtros');
    const last = page.getByRole('group', { name: 'Marca' }).getByRole('button').last();
    await last.click();
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const [end, footer] = await Promise.all([
      last.boundingBox(),
      page.getByRole('button', { name: /^Ver \d+ publicaciones$/ }).boundingBox(),
    ]);
    expect((end?.y ?? 0) + (end?.height ?? 0)).toBeLessThan((footer?.y ?? 0) - 13);
  });
});

test('EXP-A9: el rango fija la moneda y avisa lo que queda afuera', async ({ page, isMobile }) => {
  await page.goto(isMobile ? '/filtros' : '/');
  await page.getByRole('textbox', { name: 'Desde' }).pressSequentially('100000', { delay: 20 });
  await expect(page).toHaveURL(/\?min=100000$/);
  await expect(page.getByRole('textbox', { name: 'Desde' })).toBeFocused();
  // «Pesos» también es una categoría.
  const currency = page.getByRole('group', { name: 'Moneda' });
  await expect(currency.getByRole('button', { name: 'Pesos' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  const count = (total: number) =>
    isMobile
      ? page.getByRole('button', { name: `Ver ${total} publicaciones` })
      : page.getByRole('heading', { name: `${total} publicaciones` });
  await expect(count(IN_PESOS)).toBeVisible();
  await expect(
    page.getByText(`${IN_DOLLARS} publicaciones en dólares quedaron afuera`),
  ).toBeVisible();

  await page.getByRole('button', { name: 'Ver en dólares' }).click();
  await expect(count(IN_DOLLARS)).toBeVisible();
  await expect(page).toHaveURL(/\?currency=USD$/);
  // El botón que se tocó ahora ofrece volver a pesos: el foco no se perdió en la página.
  expect(await page.evaluate(() => document.activeElement !== document.body)).toBe(true);
});

test('EXP-A14: la dirección abre lo mismo en otro navegador', async ({ page, isMobile }) => {
  await page.goto('/?q=hoyt&condition=used&province=V&currency=USD&min=100&max=2500');
  const label = isMobile ? '3 filtros puestos' : 'Quitar US$ 100 a US$ 2.500';
  await expect(page.getByLabel(new RegExp(label.replaceAll('$', '\\$')))).toBeVisible();
  if (isMobile) await openFilters(page);
  await expect(page.getByRole('textbox', { name: 'Hasta' })).toHaveValue('2.500');
  await expect(page.getByRole('button', { name: 'Tierra del Fuego', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

test('FUN-A14: entra en 320 px y axe no encuentra nada', async ({
  page,
  expectAccessible,
  expectNoSidewaysScroll,
}) => {
  await page.goto('/filtros?condition=used&min=100000&province=X');
  await expect(page.getByRole('group', { name: 'Marca' })).toBeVisible();
  await expect(page.getByText(/quedaron afuera$/)).toBeVisible();
  await expectAccessible();
  await page.setViewportSize({ width: 320, height: 640 });
  await expectNoSidewaysScroll();

  await page.goto('/?condition=used&min=100000&province=X');
  await expect(page.getByText(/quedaron afuera$/)).toBeVisible();
  await expectAccessible();
  await expectNoSidewaysScroll();
});

test.describe('en escritorio', () => {
  test.skip(({ isMobile }) => isMobile);

  test('EXP-A11, A13: el panel filtra al tocar, y cada filtro se quita arriba de la lista', async ({
    page,
    expectAccessible,
  }) => {
    await page.goto('/');
    await expect(page.getByRole('link', { name: /^Filtrar publicaciones/ })).toBeHidden();
    const panel = page.getByRole('region', { name: 'Filtros' });
    await panel.getByRole('button', { name: 'Usado' }).click();
    await expect(page.getByRole('heading', { name: `${USED} publicaciones` })).toBeVisible();
    await expectAccessible();

    await results(page).getByRole('button', { name: 'Quitar Usado' }).click();
    await expect(page).toHaveURL('/');
    await expect(page.getByRole('heading', { name: `${TOTAL} publicaciones` })).toBeVisible();
  });

  test('en una ventana angosta el panel deja su lugar al botón', async ({
    page,
    expectNoSidewaysScroll,
  }) => {
    await page.setViewportSize({ width: 1023, height: 800 });
    await page.goto('/');
    await expect(page.getByRole('region', { name: 'Filtros' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: /^Filtrar publicaciones/ })).toBeVisible();
    await page.setViewportSize({ width: 1024, height: 800 });
    await expect(page.getByRole('region', { name: 'Filtros' })).toBeVisible();
    await expect(page.getByRole('link', { name: /^Filtrar publicaciones/ })).toBeHidden();
    await expectNoSidewaysScroll();
  });
});
