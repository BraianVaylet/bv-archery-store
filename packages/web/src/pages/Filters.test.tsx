import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { type FakeApi, fakeApi, json, listingPage, listings, openApp } from '../test/app.tsx';

let api: FakeApi;
beforeEach(() => {
  api = fakeApi();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

const group = (name: string) => within(screen.getByRole('group', { name }));
const chip = (label: string, name: string) => group(label).getByRole('button', { name });
const chips = (label: string) =>
  group(label)
    .getAllByRole('button')
    .filter((button) => button.hasAttribute('aria-pressed'))
    .map((button) => button.textContent);
const pressed = (label: string) =>
  group(label)
    .queryAllByRole('button', { pressed: true })
    .map((button) => button.textContent);
const apply = (name: string) => screen.findByRole('button', { name });
const price = (name: 'Desde' | 'Hasta') => screen.getByRole<HTMLInputElement>('textbox', { name });
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

describe('pantalla de filtros', () => {
  it('EXP-A11: el botón dice cuántas hay y se actualiza al tocar', async () => {
    api.answer = (params) =>
      listingPage(
        listings(params.has('hand') ? 0 : params.has('condition') ? 1 : 2),
        params.has('hand') || params.has('condition') ? {} : { total: 1234 },
      );
    const { address } = openApp('/filtros?q=hoyt');
    await apply('Ver 1.234 publicaciones');
    await userEvent.click(chip('Estado', 'Usado'));
    const button = await apply('Ver 1 publicación');
    expect(button.closest('[aria-live="polite"]')).not.toBeNull();
    expect(address()).toBe('/filtros?q=hoyt&condition=used');
    await userEvent.click(chip('Mano', 'Zurdo'));
    await apply('Ninguna publicación coincide');
  });

  it('EXP-A7: varios valores de un filtro se suman, y entre filtros se combinan', async () => {
    openApp('/filtros');
    await userEvent.click(chip('Disciplina', 'Recurvo'));
    await userEvent.click(chip('Disciplina', 'Raso'));
    await userEvent.click(chip('Estado', 'Nuevo'));
    await userEvent.click(chip('Categoría', 'Miras'));
    await userEvent.click(chip('Provincia', 'CABA'));
    await waitFor(() =>
      expect(api.asked.at(-1)).toBe(
        '?category=sights&discipline=barebow&discipline=recurve&condition=new&province=C',
      ),
    );
    await userEvent.click(chip('Disciplina', 'Raso'));
    expect(pressed('Disciplina')).toEqual(['Recurvo']);
  });

  it('EXP-A8: ofrece Diestro y Zurdo; «Ambos» viene con cualquiera de las dos', () => {
    openApp('/filtros');
    expect(chips('Mano')).toEqual(['Diestro', 'Zurdo']);
  });

  it('EXP-A14: abre con lo que dice la dirección', async () => {
    openApp('/filtros?category=bows&province=V&currency=USD&min=100&max=2500');
    expect(pressed('Categoría')).toEqual(['Arcos']);
    expect(pressed('Provincia')).toEqual(['Tierra del Fuego']);
    expect(pressed('Moneda')).toEqual(['Dólares']);
    expect(price('Desde').value).toBe('100');
    expect(price('Hasta').value).toBe('2.500');
  });

  it('EXP-A13: «Limpiar» quita los filtros y deja la búsqueda y el orden', async () => {
    const { address } = openApp(
      '/filtros?q=hoyt&category=bows&min=100&currency=USD&sort=price_asc',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Limpiar' }));
    expect(address()).toBe('/filtros?q=hoyt&sort=price_asc');
    expect(price('Desde').value).toBe('');
  });

  it('si no se pudo contar, igual deja seguir', async () => {
    api.answer = () => json({ error: { code: 'INTERNAL' } }, 500);
    const { address } = openApp('/filtros?hand=left');
    await userEvent.click(await apply('Ver publicaciones'));
    expect(address()).toBe('/?hand=left');
  });
});

describe('entrar y salir', () => {
  const enter = async (path: string) => {
    const app = openApp(path);
    await userEvent.click(screen.getByRole('link', { name: /^Filtrar publicaciones/ }));
    await screen.findByRole('heading', { level: 1, name: 'Filtros' });
    return app;
  };

  it('EXP-A11: el botón lleva a la lista filtrada, y «Atrás» a la de antes', async () => {
    const { router, address } = await enter('/?q=hoyt');
    await userEvent.click(chip('Estado', 'Usado'));
    await userEvent.click(chip('Mano', 'Zurdo'));
    await userEvent.click(await apply('Ver 1 publicación'));
    expect(address()).toBe('/?q=hoyt&condition=used&hand=left');
    await act(() => router.navigate(-1));
    expect(address()).toBe('/?q=hoyt');
  });

  it('cerrar descarta lo elegido', async () => {
    const { router, address } = await enter('/?q=hoyt');
    await userEvent.click(chip('Estado', 'Usado'));
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar filtros' }));
    await waitFor(() => expect(address()).toBe('/?q=hoyt'));
    expect(router.state.historyAction).toBe('POP');
  });

  it('sin cambios, el botón vuelve a la misma lista y no suma un paso', async () => {
    const { router, address } = await enter('/?q=hoyt');
    await userEvent.click(await apply('Ver 1 publicación'));
    await waitFor(() => expect(address()).toBe('/?q=hoyt'));
    expect(router.state.historyAction).toBe('POP');
  });

  it('quien llegó con un link también puede cerrar', async () => {
    const { address } = openApp('/filtros?hand=left');
    await userEvent.click(chip('Estado', 'Usado'));
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar filtros' }));
    expect(address()).toBe('/?hand=left');
  });
});

describe('precio', () => {
  it('EXP-A9: «Desde» fija pesos y espera a que se deje de escribir', async () => {
    openApp('/filtros');
    await apply('Ver 1 publicación');
    expect(pressed('Moneda')).toEqual([]);
    vi.useFakeTimers();
    for (const value of ['1', '10', '100000']) {
      fireEvent.change(price('Desde'), { target: { value } });
      await wait(299);
    }
    expect(api.asked).toEqual(['']);
    await wait(1);
    expect(api.asked).toEqual(['', '?currency=ARS&min=100000']);
    expect(pressed('Moneda')).toEqual(['Pesos']);
    fireEvent.blur(price('Desde'));
    expect(price('Desde').value).toBe('100.000');
  });

  it('EXP-A9: el aviso de la otra moneda cambia con un toque', async () => {
    api.answer = (params) =>
      params.get('currency') === 'USD'
        ? listingPage(listings(3))
        : listingPage(listings(1), { otherCurrencyTotal: params.has('currency') ? 3 : 0 });
    const { address } = openApp('/filtros?min=100000');
    await screen.findByText('3 publicaciones en dólares quedaron afuera');
    await userEvent.click(screen.getByRole('button', { name: 'Ver en dólares' }));
    await apply('Ver 3 publicaciones');
    expect(address()).toBe('/filtros?currency=USD');
    expect(pressed('Moneda')).toEqual(['Dólares']);
    expect(price('Desde').value).toBe('');
    expect(screen.queryByText(/afuera/)).toBeNull();
  });

  describe('en un aparato lento, lo escrito no deshace lo que se tocó después', () => {
    beforeEach(() => {
      api.answer = (params) =>
        listingPage(listings(1), { otherCurrencyTotal: params.get('currency') === 'ARS' ? 3 : 0 });
    });

    const nextTurn = () => new Promise((done) => setImmediate(done));
    const until = async (isDrawn: () => boolean) => {
      while (!isDrawn()) await nextTurn();
    };
    /**
     * Deja a React dibujar de a partes, como en el navegador. Con `act`, el dibujo y sus efectos
     * son un solo paso, y acá importa lo que entra en el medio.
     */
    const slowDown = () => {
      vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', false);
      let now = performance.now();
      vi.spyOn(performance, 'now').mockImplementation(() => {
        now += 10;
        return now;
      });
    };
    const leaveAndTouch = async (button: HTMLElement) => {
      price('Desde').blur();
      await Promise.resolve();
      button.click();
    };

    it('EXP-A9: el reloj se cumple apenas se dibuja la otra moneda', async () => {
      const { address } = openApp('/filtros?min=100000');
      const change = await screen.findByRole('button', { name: 'Ver en dólares' });
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      price('Desde').focus();
      slowDown();
      await leaveAndTouch(change);
      await until(() => pressed('Moneda').includes('Dólares'));
      vi.advanceTimersByTime(300);
      expect(address()).toBe('/filtros?currency=USD');
      expect(price('Desde').value).toBe('');
    });

    it('EXP-A9: el reloj se cumple antes de que se dibuje', async () => {
      const { address } = openApp('/filtros?min=100000');
      const change = await screen.findByRole('button', { name: 'Ver en dólares' });
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      price('Desde').focus();
      fireEvent.change(price('Desde'), { target: { value: '200000' } });
      slowDown();
      await leaveAndTouch(change);
      await nextTurn();
      expect(pressed('Moneda')).toEqual(['Pesos']);
      vi.advanceTimersByTime(300);
      expect(address()).toBe('/filtros?currency=USD');
      await until(() => pressed('Moneda').includes('Dólares'));
      expect(price('Desde').value).toBe('');
    });

    it('EXP-A13: «Limpiar» también saca el precio recién escrito', async () => {
      const { address } = openApp('/filtros?condition=used');
      await apply('Ver 1 publicación');
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      price('Desde').focus();
      fireEvent.change(price('Desde'), { target: { value: '200000' } });
      slowDown();
      await leaveAndTouch(screen.getByRole('button', { name: 'Limpiar' }));
      await until(() => pressed('Estado').length === 0);
      vi.advanceTimersByTime(300);
      expect(address()).toBe('/filtros');
      expect(price('Desde').value).toBe('');
    });
  });

  it('elegir la moneda no borra el rango', async () => {
    const { address } = openApp('/filtros?min=100');
    await userEvent.click(chip('Moneda', 'Dólares'));
    expect(address()).toBe('/filtros?min=100&currency=USD');
  });

  it('«Desde» mayor que «Hasta» se intercambian, pero no mientras se escribe', async () => {
    const { address } = openApp('/filtros?min=100000');
    await apply('Ver 1 publicación');
    vi.useFakeTimers();
    fireEvent.change(price('Hasta'), { target: { value: '5' } });
    await wait(300);
    expect(address()).toBe('/filtros?min=5&max=100000');
    expect([price('Desde').value, price('Hasta').value]).toEqual(['100.000', '5']);

    fireEvent.change(price('Hasta'), { target: { value: '500000' } });
    await wait(300);
    expect(address()).toBe('/filtros?min=100000&max=500000');

    fireEvent.change(price('Hasta'), { target: { value: '50' } });
    fireEvent.blur(price('Hasta'));
    expect([price('Desde').value, price('Hasta').value]).toEqual(['50', '100.000']);
    expect(address()).toBe('/filtros?min=50&max=100000');
  });

  it('pasar de un campo al otro no los intercambia: puede ser justo lo que se va a corregir', () => {
    openApp('/filtros?min=100000');
    fireEvent.change(price('Hasta'), { target: { value: '50' } });
    fireEvent.blur(price('Hasta'), { relatedTarget: price('Desde') });
    expect([price('Desde').value, price('Hasta').value]).toEqual(['100.000', '50']);
  });

  it.each(['-5', '0', '1e9', '9999999999', 'mucho'])('ignora «%s»', async (typed) => {
    const { address } = openApp('/filtros');
    fireEvent.change(price('Hasta'), { target: { value: typed } });
    fireEvent.blur(price('Hasta'));
    expect(address()).toBe('/filtros');
    expect(price('Hasta').value).toBe('');
  });
});

describe('listas largas', () => {
  it('muestra ocho provincias y las demás a pedido', async () => {
    openApp('/filtros');
    expect(chips('Provincia')).toHaveLength(8);
    const all = group('Provincia').getByRole('button', { name: 'Ver todas (24)' });
    expect(all.getAttribute('aria-expanded')).toBe('false');
    await userEvent.click(all);
    expect(chips('Provincia')).toHaveLength(24);
    await userEvent.click(group('Provincia').getByRole('button', { name: 'Ver menos' }));
    expect(chips('Provincia')).toHaveLength(8);
  });

  it('una elegida no se esconde, ni al quitarla: el foco se perdería', async () => {
    openApp('/filtros?province=V');
    expect(chips('Provincia')).toHaveLength(9);
    await userEvent.click(chip('Provincia', 'Tierra del Fuego'));
    expect(pressed('Provincia')).toEqual([]);
    expect(document.activeElement).toBe(chip('Provincia', 'Tierra del Fuego'));
  });
});

describe('marcas', () => {
  it('EXP-A10: ofrece las que tienen publicaciones, primero las que más', async () => {
    api.brands = () => ({
      items: [
        { name: 'Avalon', count: 1 },
        { name: 'Hoyt', count: 7 },
        { name: 'Shibuya', count: 1 },
      ],
    });
    const { address } = openApp('/filtros');
    await screen.findByRole('group', { name: 'Marca' });
    expect(chips('Marca')).toEqual(['Hoyt', 'Avalon', 'Shibuya']);
    await userEvent.click(chip('Marca', 'Hoyt'));
    expect(address()).toBe('/filtros?brand=Hoyt');
  });

  it('una marca de la dirección que ya no está se puede quitar', async () => {
    const { address } = openApp('/filtros?brand=Easton');
    await screen.findByRole('group', { name: 'Marca' });
    await userEvent.click(chip('Marca', 'Easton'));
    expect(address()).toBe('/filtros');
  });

  it('sin marcas no hay sección', async () => {
    openApp('/filtros');
    await apply('Ver 1 publicación');
    await waitFor(() => expect(screen.queryByText('Cargando marcas')).toBeNull());
    expect(screen.queryByRole('group', { name: 'Marca' })).toBeNull();
  });

  it('FUN-A6: si fallan, los demás filtros siguen y se puede reintentar', async () => {
    api.brands = () => json({ error: { code: 'INTERNAL' } }, 500);
    openApp('/filtros');
    await screen.findByRole('alert');
    chip('Estado', 'Usado');
    api.brands = () => ({ items: [{ name: 'Hoyt', count: 1 }] });
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    await screen.findByRole('group', { name: 'Marca' });
  });
});
