import { expect, test } from './fixtures.ts';

test('los componentes no tienen problemas de accesibilidad ni scroll horizontal', async ({
  page,
  expectAccessible,
  expectNoSidewaysScroll,
}) => {
  await page.goto('/gallery.html');
  await page.getByRole('button', { name: 'Enviar' }).click();
  await expect(page.getByText('Elegí una provincia.')).toBeVisible();
  await expectAccessible();

  await page.setViewportSize({ width: 320, height: 640 });
  await expectNoSidewaysScroll();
});

test('el contraste alcanza también con el mouse encima', async ({ page, expectAccessible }) => {
  await page.goto('/gallery.html');
  for (const name of ['Publicar', 'Frenar', 'Limpiar', 'Borrar publicación']) {
    await page.getByRole('button', { name }).hover();
    await expectAccessible();
  }
});

test('el diálogo encierra el foco y lo devuelve', async ({ page, expectAccessible }) => {
  await page.goto('/gallery.html');
  const opener = page.getByRole('button', { name: 'Borrar publicación' });
  await opener.click();
  await expect(page.getByRole('button', { name: 'Cancelar' })).toBeFocused();
  await expectAccessible();
  await page.keyboard.press('Escape');
  await expect(opener).toBeFocused();
});
