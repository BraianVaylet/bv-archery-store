import { expect, TOTAL, test } from './fixtures.ts';

const PATH = '/?category=bows&sort=price_asc';

test('EXP-A14, FUN-A5: «Atrás» vuelve al mismo punto, con lo ya cargado y los mismos filtros', async ({
  page,
}) => {
  await page.goto(PATH);
  const cards = page.getByRole('main').getByRole('listitem');
  await expect(cards).toHaveCount(20);
  await page.getByRole('button', { name: 'Ver más' }).click();
  await expect(cards).toHaveCount(40);

  const chosen = cards.nth(33).getByRole('link');
  await chosen.scrollIntoViewIfNeeded();
  const position = await page.evaluate(() => window.scrollY);
  expect(position).toBeGreaterThan(1000);
  await chosen.click();
  await expect(page.getByRole('heading', { level: 1, name: 'Publicación' })).toBeFocused();
  expect(await page.evaluate(() => window.scrollY)).toBe(0);

  await page.goBack();
  await expect(page).toHaveURL(PATH);
  await expect(cards).toHaveCount(40);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(position);
  await expect(chosen).toBeInViewport();
});

test('las fotos no mueven la página al llegar', async ({ page }) => {
  let release = () => {};
  const arrival = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/media/**', async (route) => {
    await arrival;
    await route.fallback();
  });
  await page.goto('/', { waitUntil: 'commit' });
  const cards = page.getByRole('main').getByRole('listitem');
  await expect(cards).toHaveCount(20);
  await page.evaluate(() => document.fonts.ready);
  const boxes = async () => Promise.all((await cards.all()).map((card) => card.boundingBox()));
  const before = await boxes();

  release();
  const photo = cards.first().locator('img');
  await expect
    .poll(() => photo.evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBeGreaterThan(0);
  expect(await boxes()).toEqual(before);
});

test('EXP-A1: dos columnas en el celular, con la primera destacada si son impares', async ({
  page,
  isMobile,
}) => {
  await page.goto('/');
  const cards = page.getByRole('main').getByRole('listitem');
  const [first, second, third] = await Promise.all(
    [0, 1, 2].map((index) => cards.nth(index).boundingBox()),
  );
  if (isMobile) {
    expect(first?.width).toBeGreaterThan(2 * (second?.width ?? 0));
    expect(second?.y).toBe(third?.y);
  } else {
    expect(first?.width).toBe(second?.width);
    expect(first?.y).toBe(third?.y);
  }
});

test('FUN-A14: con la lista cargada entra en 320 px y axe no encuentra nada', async ({
  page,
  expectAccessible,
  expectNoSidewaysScroll,
}) => {
  await page.goto('/?category=sights');
  await expect(page.getByRole('heading', { name: `${TOTAL} publicaciones` })).toBeVisible();
  await expectAccessible();
  await page.setViewportSize({ width: 320, height: 640 });
  await expectNoSidewaysScroll();
});

test('EXP-A3, A6, A16: buscar sin resultados y volver a ver todo', async ({
  page,
  expectAccessible,
}) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: `${TOTAL} publicaciones` })).toBeVisible();
  await page.getByRole('searchbox', { name: 'Buscar publicaciones' }).pressSequentially('zapatos');
  await expect(page).toHaveURL('/?q=zapatos');
  await expect(page.getByRole('heading', { name: '0 publicaciones' })).toBeVisible();
  await expect(page.getByRole('searchbox')).toBeFocused();
  await expectAccessible();

  await page.getByRole('button', { name: 'Ver todo' }).click();
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('heading', { name: `${TOTAL} publicaciones` })).toBeVisible();
});

test('EXP-A12: la categoría elegida se ve al entrar, sin mover la página', async ({ page }) => {
  await page.goto('/?category=other');
  const chosen = page.getByRole('button', { name: 'Otros' });
  await expect(chosen).toHaveAttribute('aria-pressed', 'true');
  await expect(chosen).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test('la tira muestra una categoría cortada, así se nota que hay más', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'En escritorio la barra de desplazamiento está a la vista.');
  await page.goto('/');
  const icons = page.getByRole('group', { name: 'Categorías' }).locator('svg');
  for (const width of [320, 360, 375, 390, 412, 430]) {
    await page.setViewportSize({ width, height: 800 });
    const cut = await icons.evaluateAll(
      (all, edge) =>
        all.some((icon) => {
          const disc = icon.parentElement?.getBoundingClientRect();
          return disc && disc.left < edge - 6 && disc.right > edge + 6;
        }),
      width,
    );
    expect(cut, `a ${width} px`).toBe(true);
  }
});

test('FUN-A15: la tira se recorre con teclado y el foco se ve entero', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Todo' }).focus();
  for (let step = 0; step < 13; step++) {
    await page.keyboard.press('Tab');
    await expect(page.locator(':focus')).toBeInViewport({ ratio: 1 });
  }
  await expect(page.getByRole('button', { name: 'Otros' })).toBeFocused();
});

test('el botón de filtros está solo en el celular y lleva la búsqueda', async ({
  page,
  isMobile,
}) => {
  await page.goto('/?q=hoyt&category=bows');
  const filters = page.getByRole('link', { name: 'Filtrar publicaciones' });
  if (!isMobile) return expect(filters).toBeHidden();
  const box = await filters.boundingBox();
  expect(Math.min(box?.width ?? 0, box?.height ?? 0)).toBeGreaterThanOrEqual(44);
  await filters.click();
  await expect(page).toHaveURL('/filtros?q=hoyt&category=bows');
});
