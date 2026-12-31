import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  type FakeApi,
  fakeApi,
  json,
  listing,
  listingPage,
  listings,
  onDesktop,
  openApp,
} from '../test/app.tsx';

let api: FakeApi;

beforeEach(() => {
  api = fakeApi();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const count = (name: string) => screen.findByRole('heading', { level: 2, name });
const cards = () => screen.queryAllByRole('listitem').filter((item) => item.querySelector('h3'));
const titles = () => cards().map((card) => within(card).getByRole('link').textContent);
const searchBox = () =>
  screen.getByRole<HTMLInputElement>('searchbox', { name: 'Buscar publicaciones' });
const category = (name: string) =>
  within(screen.getByRole('group', { name: 'Categorías' })).getByRole('button', { name });
const pressed = () =>
  within(screen.getByRole('group', { name: 'Categorías' }))
    .getAllByRole('button', { pressed: true })
    .map((button) => button.textContent);

describe('lista', () => {
  it('EXP-A1: cada tarjeta lleva portada, precio, título, estado y localidad', async () => {
    openApp('/');
    await count('1 publicación');
    expect(api.asked).toEqual(['']);
    const [card] = cards();
    if (!card) throw new Error('sin tarjeta');
    within(card).getByText('$ 285.000');
    within(card).getByText('Usado · Bahía Blanca');
    const link = within(card).getByRole('link', { name: 'Mira Shibuya Ultima' });
    expect(link.getAttribute('href')).toBe('/p/aB3dE6gH9j/mira-shibuya-ultima');
    expect(card.querySelector('img')?.getAttribute('src')).toBe(
      '/media/3f1e9a52-7b0c-4c55-9d3e-0a1b2c3d4e5f/thumb',
    );
  });

  it('EXP-A1: sin estado, solo la localidad', async () => {
    api.answer = () => listingPage([listing({ condition: null })]);
    openApp('/');
    await count('1 publicación');
    expect(screen.getByText('Bahía Blanca').textContent).toBe('Bahía Blanca');
  });

  it('las fotos que se ven al entrar no esperan; las demás, sí', async () => {
    api.answer = () => listingPage(listings(20));
    const { container } = openApp('/');
    await count('20 publicaciones');
    const images = [...container.querySelectorAll('main img')];
    expect(images.map((image) => image.getAttribute('loading')).slice(0, 6)).toEqual([
      null,
      null,
      null,
      null,
      'lazy',
      'lazy',
    ]);
    expect(images.filter((image) => image.getAttribute('fetchpriority') === 'high')).toEqual([
      images[0],
    ]);
  });

  it.each([
    [1, '1 publicación'],
    [2, '2 publicaciones'],
    [1234, '1.234 publicaciones'],
  ])('EXP-A3: con %i dice «%s»', async (total, text) => {
    api.answer = () => listingPage(listings(1), { total });
    openApp('/');
    const heading = await count(text);
    expect(heading.closest('[aria-live="polite"]')).not.toBeNull();
  });

  it('EXP-A3: el lugar del anuncio está antes que la cuenta', () => {
    api.answer = () => new Promise(() => {});
    const { container } = openApp('/');
    expect(container.querySelector('main [aria-live="polite"]')).not.toBeNull();
    screen.getByText('Cargando publicaciones');
    expect(cards()).toEqual([]);
  });

  it('con una cantidad impar la primera va destacada, y no cambia al traer más', async () => {
    api.answer = (params) =>
      params.has('cursor')
        ? listingPage(listings(1, 21), { total: 21 })
        : listingPage(listings(20), { total: 21, nextCursor: 'dos' });
    openApp('/');
    await count('21 publicaciones');
    const featured = () => cards().filter((card) => card.className.includes('col-span-2'));
    expect(featured()).toHaveLength(1);
    await userEvent.click(screen.getByRole('button', { name: 'Ver más' }));
    await screen.findByText('Flechas 21');
    expect(featured()).toEqual([cards()[0]]);
  });

  it.each([1, 2, 20])('con %i no hay destacada', async (total) => {
    api.answer = () => listingPage(listings(total));
    openApp('/');
    await screen.findByText('Flechas 1');
    expect(cards().filter((card) => card.className.includes('col-span-2'))).toEqual([]);
  });
});

describe('«Ver más»', () => {
  const twoPages = (params: URLSearchParams) =>
    params.has('cursor')
      ? listingPage(listings(2, 21), { total: 22 })
      : listingPage(listings(20), { total: 22, nextCursor: 'dos' });

  it('EXP-A2: suma las siguientes, lleva el foco a la primera nueva y se va al final', async () => {
    api.answer = twoPages;
    openApp('/?category=arrows');
    await count('22 publicaciones');
    await userEvent.click(screen.getByRole('button', { name: 'Ver más' }));
    const next = await screen.findByRole('link', { name: 'Flechas 21' });
    expect(api.asked).toEqual(['?category=arrows', '?category=arrows&cursor=dos']);
    expect(titles()).toHaveLength(22);
    await waitFor(() => expect(document.activeElement).toBe(next));
    expect(screen.queryByRole('button', { name: 'Ver más' })).toBeNull();
  });

  it('no saca a nadie de donde está escribiendo', async () => {
    let release = () => {};
    api.answer = (params) =>
      params.has('cursor')
        ? new Promise((resolve) => {
            release = () => resolve(twoPages(params));
          })
        : twoPages(params);
    openApp('/');
    await count('22 publicaciones');
    await userEvent.click(screen.getByRole('button', { name: 'Ver más' }));
    act(() => searchBox().focus());
    await act(async () => release());
    await screen.findByText('Flechas 21');
    expect(document.activeElement).toBe(searchBox());
  });

  it('FUN-A6: si falla no se pierde lo que ya estaba', async () => {
    let fails = true;
    api.answer = (params) =>
      params.has('cursor') && fails
        ? json({ error: { code: 'INTERNAL', requestId: 'k3v9q1' } }, 500)
        : twoPages(params);
    openApp('/');
    await count('22 publicaciones');
    await userEvent.click(screen.getByRole('button', { name: 'Ver más' }));
    await screen.findByRole('alert');
    expect(titles()).toHaveLength(20);
    fails = false;
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    await screen.findByText('Flechas 21');
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('buscar', () => {
  it('EXP-A6: espera 300 ms sin teclear y consulta una vez', async () => {
    const { address } = openApp('/');
    await count('1 publicación');
    vi.useFakeTimers();
    for (const value of ['h', 'ho', 'hoyt']) {
      fireEvent.change(searchBox(), { target: { value } });
      await act(() => vi.advanceTimersByTimeAsync(299));
    }
    expect(api.asked).toEqual(['']);
    await act(() => vi.advanceTimersByTimeAsync(1));
    expect(api.asked).toEqual(['', '?q=hoyt']);
    expect(address()).toBe('/?q=hoyt');
  });

  it('EXP-A6: una respuesta vieja no pisa a una nueva', async () => {
    const pending: Record<string, () => void> = {};
    const signals: Record<string, AbortSignal> = {};
    api.answer = (params, signal) => {
      const q = params.get('q') ?? '';
      signals[q] = signal;
      if (!q) return listingPage([listing()]);
      return new Promise((resolve) => {
        pending[q] = () => resolve(listingPage([listing({ title: `Resultado de ${q}` })]));
      });
    };
    openApp('/');
    await count('1 publicación');
    await userEvent.type(searchBox(), 'arco{Enter}');
    await waitFor(() => expect(pending.arco).toBeDefined());
    await userEvent.type(searchBox(), 's{Enter}');
    await waitFor(() => expect(pending.arcos).toBeDefined());
    await act(async () => pending.arcos?.());
    await screen.findByText('Resultado de arcos');
    await act(async () => pending.arco?.());
    expect(titles()).toEqual(['Resultado de arcos']);
    expect(signals.arco?.aborted).toBe(true);
  });

  it('Enter busca sin esperar', async () => {
    const { address } = openApp('/');
    await userEvent.type(searchBox(), 'hoyt{Enter}');
    expect(address()).toBe('/?q=hoyt');
  });

  it('irse del buscador busca lo escrito: el botón de filtros no lo pierde', async () => {
    openApp('/');
    await userEvent.type(searchBox(), 'hoyt');
    await userEvent.tab();
    const filters = screen.getByRole('link', { name: 'Filtrar publicaciones' });
    // Antes de que se cumplan los 300 ms.
    await waitFor(() => expect(filters.getAttribute('href')).toBe('/filtros?q=hoyt'), {
      timeout: 200,
    });
  });

  it('elegir una categoría mientras se escribe conserva las dos cosas', async () => {
    const { address } = openApp('/');
    fireEvent.change(searchBox(), { target: { value: 'hoyt' } });
    fireEvent.click(category('Miras'));
    expect(address()).toBe('/?category=sights');
    await waitFor(() => expect(address()).toBe('/?category=sights&q=hoyt'));
    expect(searchBox().value).toBe('hoyt');
  });

  it('corregir la búsqueda no llena el historial', async () => {
    const { router, address } = openApp('/');
    await userEvent.type(searchBox(), 'arco{Enter}');
    await userEvent.type(searchBox(), 's{Enter}');
    expect(address()).toBe('/?q=arcos');
    await act(() => router.navigate(-1));
    expect(address()).toBe('/');
    expect(searchBox().value).toBe('');
  });

  it('los espacios de más no buscan de nuevo ni se borran mientras se escribe', async () => {
    const { address } = openApp('/?q=mira');
    await userEvent.type(searchBox(), ' ');
    await new Promise((resolve) => setTimeout(resolve, 350));
    expect(address()).toBe('/?q=mira');
    expect(searchBox().value).toBe('mira ');
  });

  it('la búsqueda que salió de acá no vuelve a pisar el campo', async () => {
    openApp('/');
    await userEvent.type(searchBox(), 'mira ');
    await waitFor(() => expect(api.asked.at(-1)).toBe('?q=mira'));
    expect(searchBox().value).toBe('mira ');
  });

  it('mientras llega lo nuevo sigue a la vista lo anterior, marcado como viejo', async () => {
    let release = () => {};
    api.answer = (params) =>
      params.has('q')
        ? new Promise((resolve) => {
            release = () => resolve(listingPage(listings(2)));
          })
        : listingPage([listing()]);
    openApp('/');
    await count('1 publicación');
    await userEvent.type(searchBox(), 'flechas{Enter}');
    expect(titles()).toEqual(['Mira Shibuya Ultima']);
    expect(cards()[0]?.closest('[aria-busy="true"]')).not.toBeNull();
    await act(async () => release());
    await count('2 publicaciones');
    expect(cards()[0]?.closest('[aria-busy="true"]')).toBeNull();
  });
});

describe('categorías', () => {
  it('EXP-A12: la tira usa el filtro de la dirección', async () => {
    const { address } = openApp('/?q=hoyt');
    expect(pressed()).toEqual(['Todo']);
    await userEvent.click(category('Miras'));
    expect(address()).toBe('/?q=hoyt&category=sights');
    expect(pressed()).toEqual(['Miras']);
    await waitFor(() => expect(api.asked.at(-1)).toBe('?q=hoyt&category=sights'));
    await userEvent.click(category('Todo'));
    expect(address()).toBe('/?q=hoyt');
  });

  it('EXP-A12: tocar la elegida la quita', async () => {
    const { address } = openApp('/?category=sights');
    await userEvent.click(category('Miras'));
    expect(address()).toBe('/');
    expect(pressed()).toEqual(['Todo']);
  });

  it('EXP-A12: muestra varias si se eligieron en los filtros, y tocar una deja esa', async () => {
    const { address } = openApp('/?category=bows&category=arrows');
    expect(pressed()).toEqual(['Arcos', 'Flechas']);
    await userEvent.click(category('Arcos'));
    expect(address()).toBe('/?category=bows');
  });

  it('están las del catálogo, con «Todo» primero', () => {
    openApp('/');
    const names = within(screen.getByRole('group', { name: 'Categorías' }))
      .getAllByRole('button')
      .map((button) => button.textContent);
    expect(names).toHaveLength(14);
    expect(names[0]).toBe('Todo');
  });
});

describe('orden y dirección', () => {
  const order = () => screen.getByRole<HTMLSelectElement>('combobox', { name: 'Ordenar' });

  it('EXP-A15: más recientes, menor y mayor precio', async () => {
    const { address } = openApp('/');
    expect([...order().options].map((option) => option.text)).toEqual([
      'Más recientes',
      'Menor precio',
      'Mayor precio',
    ]);
    expect(order().selectedOptions[0]?.text).toBe('Más recientes');
    await userEvent.selectOptions(order(), 'Menor precio');
    expect(address()).toBe('/?sort=price_asc');
    await waitFor(() => expect(api.asked.at(-1)).toBe('?currency=ARS&sort=price_asc'));
  });

  it('EXP-A15: al volver a «Más recientes» no queda ninguna moneda elegida', async () => {
    const { address } = openApp('/?sort=price_desc');
    await userEvent.selectOptions(order(), 'Más recientes');
    expect(address()).toBe('/');
    await waitFor(() => expect(api.asked.at(-1)).toBe(''));
  });

  it('EXP-A14: la dirección alcanza para ver lo mismo', async () => {
    openApp('/?q=hoyt&category=bows&sort=price_desc&currency=USD&inventado=1&cursor=viejo');
    await count('1 publicación');
    expect(searchBox().value).toBe('hoyt');
    expect(pressed()).toEqual(['Arcos']);
    expect(order().value).toBe('price_desc');
    expect(api.asked).toEqual(['?q=hoyt&category=bows&currency=USD&sort=price_desc']);
  });

  it('EXP-A14, FUN-A5: «Atrás» vuelve a la misma lista sin pedirla de nuevo', async () => {
    api.answer = (params) =>
      params.has('cursor')
        ? listingPage(listings(20, 21), { total: 40 })
        : listingPage(listings(20), { total: 40, nextCursor: 'dos' });
    const { router, address } = openApp('/?category=arrows&sort=price_asc');
    await count('40 publicaciones');
    await userEvent.click(screen.getByRole('button', { name: 'Ver más' }));
    await userEvent.click(await screen.findByRole('link', { name: 'Flechas 30' }));
    await screen.findByRole('heading', { level: 1, name: 'Publicación' });
    await act(() => router.navigate(-1));
    expect(address()).toBe('/?category=arrows&sort=price_asc');
    expect(titles()).toHaveLength(40);
    expect(api.asked).toHaveLength(2);
  });
});

describe('vacío y errores', () => {
  it('EXP-A16: sin resultados ofrece ver todo, y el foco no se pierde', async () => {
    api.answer = (params) => listingPage(params.has('q') ? [] : listings(2));
    const { address } = openApp('/?q=zapatos&category=bows&sort=price_asc');
    await count('0 publicaciones');
    screen.getByRole('heading', { level: 2, name: 'No hay publicaciones con esa búsqueda.' });
    screen.getByText('Probá con otra palabra o mirá todas las categorías.');
    await userEvent.click(screen.getByRole('button', { name: 'Ver todo' }));
    await count('2 publicaciones');
    expect(address()).toBe('/');
    expect(searchBox().value).toBe('');
    expect(document.activeElement?.textContent).toBe('2 publicaciones');
  });

  it('EXP-A17: mientras llega todo, no dice que el sitio está vacío', async () => {
    let release = () => {};
    api.answer = (params) =>
      params.has('q')
        ? listingPage([])
        : new Promise((resolve) => {
            release = () => resolve(listingPage(listings(2)));
          });
    openApp('/?q=zapatos');
    await userEvent.click(await screen.findByRole('button', { name: 'Ver todo' }));
    expect(screen.queryByText('Todavía no hay publicaciones.')).toBeNull();
    await act(async () => release());
    await count('2 publicaciones');
  });

  it('EXP-A17: sin ninguna publicación invita a vender', async () => {
    api.answer = () => listingPage([]);
    openApp('/');
    await screen.findByRole('heading', { level: 2, name: 'Todavía no hay publicaciones.' });
    screen.getByText('Sé el primero en vender.');
    const main = within(screen.getByRole('main'));
    expect(main.getByRole('link', { name: 'Vender' }).getAttribute('href')).toBe('/vender');
    expect(main.queryByRole('button', { name: 'Ver todo' })).toBeNull();
  });

  it('EXP-A17: si las hay en la otra moneda, no dice que no hay ninguna', async () => {
    api.answer = () => listingPage([], { otherCurrencyTotal: 3 });
    openApp('/?sort=price_asc');
    await screen.findByRole('heading', {
      level: 2,
      name: 'No hay publicaciones con esa búsqueda.',
    });
  });

  it('FUN-A6: si falla lo dice, con el buscador a mano, y «Reintentar» lo resuelve', async () => {
    api.answer = () => json({ error: { code: 'INTERNAL', requestId: 'k3v9q1' } }, 500);
    openApp('/');
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toBe('Algo salió mal. Probá de nuevo.Código: k3v9q1');
    searchBox();
    api.answer = () => listingPage([listing()]);
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    await count('1 publicación');
  });
});

describe('filtros puestos', () => {
  const FILTERED = '/?q=hoyt&category=bows&condition=used&min=100000&sort=price_asc';
  const summary = () => screen.getByRole('region', { name: 'Publicaciones' });

  it('EXP-A13: el botón dice cuántos hay', async () => {
    openApp(FILTERED);
    await count('1 publicación');
    const link = screen.getByRole('link', { name: 'Filtrar publicaciones, 3 filtros puestos' });
    expect(link.textContent).toBe('3');
  });

  it('EXP-A13: con uno, en singular', async () => {
    openApp('/?hand=left');
    screen.getByRole('link', { name: 'Filtrar publicaciones, 1 filtro puesto' });
  });

  it('EXP-A9: avisa cuántas quedaron en la otra moneda, y un toque cambia', async () => {
    api.answer = (params) =>
      params.get('currency') === 'USD'
        ? listingPage(listings(3), { otherCurrencyTotal: 1 })
        : listingPage(listings(2), { otherCurrencyTotal: 3 });
    const { address } = openApp('/?min=100000&sort=price_asc');
    await screen.findByText('3 publicaciones en dólares quedaron afuera');
    await userEvent.click(screen.getByRole('button', { name: 'Ver en dólares' }));
    // El rango estaba en pesos: en dólares no querría decir lo mismo.
    expect(address()).toBe('/?sort=price_asc&currency=USD');
    await count('3 publicaciones');
    screen.getByText('1 publicación en pesos quedó afuera');
  });

  it('EXP-A9: sin moneda fijada no avisa', async () => {
    openApp('/');
    await count('1 publicación');
    expect(screen.queryByText(/afuera/)).toBeNull();
  });

  it('en el celular no hay panel ni se piden las marcas', async () => {
    openApp('/');
    await count('1 publicación');
    expect(screen.queryByRole('region', { name: 'Filtros' })).toBeNull();
    expect(api.brandRequests).toBe(0);
  });

  it('EXP-A11: en escritorio hay un panel con efecto inmediato, que «Atrás» deshace', async () => {
    onDesktop();
    const { router, address } = openApp('/');
    const panel = within(screen.getByRole('region', { name: 'Filtros' }));
    await userEvent.click(panel.getByRole('button', { name: 'Usado' }));
    expect(address()).toBe('/?condition=used');
    await waitFor(() => expect(api.asked.at(-1)).toBe('?condition=used'));
    await act(() => router.navigate(-1));
    expect(address()).toBe('/');
  });

  it('un toque que no cambia la dirección no suma un paso a «Atrás»', async () => {
    onDesktop();
    const { router } = openApp('/?min=100000');
    const { key } = router.state.location;
    // Con un rango la moneda no puede faltar: quitar «Pesos» lo deja donde estaba.
    await userEvent.click(
      within(screen.getByRole('group', { name: 'Moneda' })).getByRole('button', { name: 'Pesos' }),
    );
    expect(router.state.location.key).toBe(key);
  });

  it('EXP-A13: en escritorio cada filtro se quita con un toque, y «Limpiar» los quita todos', async () => {
    onDesktop();
    const { address } = openApp(FILTERED);
    await count('1 publicación');
    const placed = within(summary());
    expect(
      placed.getAllByRole('button', { name: /^Quitar/ }).map((chip) => chip.textContent),
    ).toEqual(['Arcos', 'Usado', 'Desde $ 100.000']);
    await userEvent.click(placed.getByRole('button', { name: 'Quitar Usado' }));
    expect(address()).toBe('/?q=hoyt&category=bows&min=100000&sort=price_asc');
    expect(document.activeElement?.textContent).toBe('1 publicación');
    await userEvent.click(placed.getByRole('button', { name: 'Limpiar' }));
    expect(address()).toBe('/?q=hoyt&sort=price_asc');
    expect(placed.queryByRole('button', { name: 'Limpiar' })).toBeNull();
  });
});
