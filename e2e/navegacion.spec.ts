import { expect, signedIn, test } from './fixtures.ts';

const PUBLIC = [
  '/',
  '/filtros',
  '/p/k3v9q1zx0a',
  '/vendedor/7b0c9a52-3f1e-4c55-9d3e-0a1b2c3d4e5f',
  '/ingresar',
  '/crear-cuenta',
  '/verificar',
  '/recuperar',
  '/calificar/abc.def',
  '/terminos',
  '/privacidad',
  '/no-existe',
];
const PRIVATE = [
  '/vender',
  '/vender/listo/k3v9q1zx0a',
  '/mis-ventas',
  '/mis-ventas/7b0c9a52-3f1e-4c55-9d3e-0a1b2c3d4e5f/editar',
  '/cuenta',
];

for (const [paths, session] of [
  [PUBLIC, { user: null }],
  [PRIVATE, signedIn],
] as const) {
  test.describe(session.user ? 'con cuenta' : 'sin cuenta', () => {
    test.use(session);

    for (const path of paths) {
      test(`FUN-A14: ${path} entra en 320 px y axe no encuentra nada`, async ({
        page,
        expectAccessible,
        expectNoSidewaysScroll,
      }) => {
        await page.goto(path);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await expectAccessible();
        await page.setViewportSize({ width: 320, height: 640 });
        await expectNoSidewaysScroll();
      });
    }
  });
}

test('FUN-A1: barra fija abajo en el celular, encabezado en escritorio', async ({
  page,
  isMobile,
}) => {
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Principal' });
  await expect(nav).toHaveCount(1);
  await expect(nav.getByRole('link')).toHaveCount(4);

  const box = await nav.boundingBox();
  const height = page.viewportSize()?.height ?? 0;
  if (isMobile) expect((box?.y ?? 0) + (box?.height ?? 0)).toBe(height);
  else expect(box?.y).toBeLessThan(100);

  for (const link of await nav.getByRole('link').all()) {
    const target = await link.boundingBox();
    expect(target?.height).toBeGreaterThanOrEqual(44);
    expect(target?.width).toBeGreaterThanOrEqual(44);
  }
});

test('FUN-A2: «Vender» sin cuenta pide ingresar y recuerda el destino', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Vender' }).click();
  await expect(page).toHaveURL('/ingresar?volver=%2Fvender');
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();

  await page.goBack();
  await expect(page).toHaveURL('/');
});

test.describe('con sesión abierta', () => {
  test.use(signedIn);

  for (const destination of [
    '//otro.com',
    '/\\otro.com',
    'https://otro.com',
    'javascript:alert(1)',
  ]) {
    test(`FUN-A3: el destino ${destination} se ignora`, async ({ page }) => {
      await page.goto(`/ingresar?volver=${encodeURIComponent(destination)}`);
      await expect(page).toHaveURL('/');
      await expect(
        page.getByRole('heading', { level: 1, name: 'Equipo de arquería' }),
      ).toBeVisible();
    });
  }
});

test('FUN-A8: al perder la señal avisa y no toca la pantalla', async ({ page, context }) => {
  await page.goto('/');
  await context.setOffline(true);
  const notice = page.getByText('Sin conexión. Revisá tu señal y probá de nuevo.');
  await expect(notice).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await context.setOffline(false);
  await expect(notice).toBeHidden();
});

test('FUN-A15: con teclado se salta directo al contenido', async ({ page }) => {
  await page.goto('/');
  const skip = page.getByRole('link', { name: 'Ir al contenido' });
  // Playwright no espera nada antes de una tecla: sin página dibujada, el foco no va a ningún lado.
  await expect(skip).toBeAttached();
  await page.keyboard.press('Tab');
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport({ ratio: 1 });
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
});

test('abrir otra dirección en la misma pestaña empieza arriba; recargar, no', async ({ page }) => {
  const list = page.getByRole('main').getByRole('listitem');
  const scroll = () => page.evaluate(() => window.scrollY);
  await page.goto('/');
  await expect(list).toHaveCount(20);
  await page.evaluate(() => window.scrollTo(0, 700));
  await page.reload();
  await expect.poll(scroll).toBeGreaterThan(0);

  await page.goto('/?category=bows');
  await expect(list).toHaveCount(20);
  await page.evaluate(() => document.fonts.ready);
  expect(await scroll()).toBe(0);
});
