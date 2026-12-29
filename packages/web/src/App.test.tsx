import { APP_NAME } from '@bas/shared';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App.tsx';
import { createQueryClient } from './api/queryClient.ts';
import { sessionQuery } from './api/session.ts';
import { routes } from './routes.tsx';

const ANA = { id: '7b0c9a52-3f1e-4c55-9d3e-0a1b2c3d4e5f', displayName: 'Ana', email: 'ana@a.test' };

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

let fetch: ReturnType<typeof vi.fn<() => Promise<Response>>>;
beforeEach(() => {
  fetch = vi.fn(async () => json({ user: null }));
  vi.stubGlobal('fetch', fetch);
});
afterEach(() => vi.unstubAllGlobals());

const signedIn = () => fetch.mockImplementation(async () => json({ user: ANA }));

const Broken = () => {
  throw new TypeError('listing.price is undefined');
};

function open(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const queryClient = createQueryClient();
  render(<App router={router} queryClient={queryClient} />);
  const address = () => router.state.location.pathname + router.state.location.search;
  return { router, queryClient, address };
}

const title = (name: string) => screen.findByRole('heading', { level: 1, name });

describe('rutas de la spec 000', () => {
  it.each([
    ['/', 'Explorar'],
    ['/filtros', 'Filtros'],
    ['/p/k3v9q1zx0a', 'Publicación'],
    ['/p/k3v9q1zx0a/mira-shibuya', 'Publicación'],
    [`/vendedor/${ANA.id}`, 'Vendedor'],
    ['/ingresar', 'Ingresar'],
    ['/crear-cuenta', 'Creá tu cuenta'],
    ['/verificar', 'Verificá tu correo'],
    ['/recuperar', 'Recuperá tu contraseña'],
    ['/calificar/abc.def', 'Calificar'],
    ['/terminos', 'Términos'],
    ['/privacidad', 'Privacidad'],
  ])('%s se ve sin cuenta', async (path, heading) => {
    open(path);
    await title(heading);
  });

  it.each([
    ['/vender', 'Vender'],
    ['/vender/listo/k3v9q1zx0a', 'Publicada'],
    ['/mis-ventas', 'Mis ventas'],
    [`/mis-ventas/${ANA.id}/editar`, 'Editar publicación'],
    ['/cuenta', 'Tu cuenta'],
  ])('%s se ve con cuenta', async (path, heading) => {
    signedIn();
    open(path);
    await title(heading);
  });

  it('FUN-A16: el nombre sale de @bas/shared, en el encabezado y en la pestaña', async () => {
    open('/terminos');
    await title('Términos');
    expect(document.title).toBe(`Términos · ${APP_NAME}`);
    screen.getByRole('link', { name: `${APP_NAME}, ir al inicio` });
  });
});

describe('navegación', () => {
  it('FUN-A1: los mismos cuatro destinos en la barra y en el encabezado', async () => {
    open('/');
    await title('Explorar');
    const navs = screen.getAllByRole('navigation', { name: 'Principal' });
    expect(navs).toHaveLength(2);
    for (const nav of navs) {
      const links = within(nav).getAllByRole('link');
      const byName = Object.fromEntries(
        links.map((link) => [link.textContent, link.getAttribute('href')]),
      );
      expect(byName).toEqual({
        Explorar: '/',
        Vender: '/vender',
        'Mis ventas': '/mis-ventas',
        Cuenta: '/cuenta',
      });
    }
  });

  it('marca el destino actual, y «Explorar» solo en el inicio', async () => {
    signedIn();
    open('/mis-ventas');
    await title('Mis ventas');
    const current = screen
      .getAllByRole('link')
      .filter((link) => link.getAttribute('aria-current') === 'page');
    expect(current.map((link) => link.textContent)).toEqual(['Mis ventas', 'Mis ventas']);
  });

  it('al cambiar de pantalla el foco va al título, y al entrar no se mueve', async () => {
    signedIn();
    open('/');
    await title('Explorar');
    expect(document.activeElement).toBe(document.body);
    const [link] = screen.getAllByRole('link', { name: 'Cuenta' });
    if (link) await userEvent.click(link);
    const heading = await title('Tu cuenta');
    await waitFor(() => expect(document.activeElement).toBe(heading));
  });

  it('FUN-A4: una ruta inexistente lo dice y ofrece ir a explorar', async () => {
    const { address } = open('/no-existe/nada');
    await title('No encontramos esta página');
    await userEvent.click(screen.getByRole('link', { name: 'Ir a explorar' }));
    await title('Explorar');
    expect(address()).toBe('/');
  });
});

describe('rutas con cuenta', () => {
  it('FUN-A2: sin sesión lleva a ingresar y al terminar vuelve al destino', async () => {
    const { address, queryClient, router } = open('/vender?paso=2');
    await title('Ingresar');
    expect(address()).toBe('/ingresar?volver=%2Fvender%3Fpaso%3D2');

    act(() => queryClient.setQueryData(sessionQuery.queryKey, { user: ANA }));
    await title('Vender');
    expect(address()).toBe('/vender?paso=2');
    // «Atrás» no vuelve a la pantalla de ingreso.
    expect(router.state.historyAction).toBe('REPLACE');
  });

  it('FUN-A3: un destino de afuera se ignora', async () => {
    signedIn();
    const { address } = open('/ingresar?volver=//otro.com');
    await title('Explorar');
    expect(address()).toBe('/');
  });

  it('FUN-A6: mientras no sabe si hay sesión muestra que carga, no la pantalla', async () => {
    fetch.mockImplementation(() => new Promise(() => {}));
    open('/cuenta');
    await screen.findByText('Cargando');
    expect(screen.queryByRole('heading', { level: 1 })).toBeNull();
    expect(document.title).toBe(APP_NAME);
  });

  it('FUN-A6, FUN-A10: si falla lo dice con su código, y «Reintentar» lo resuelve', async () => {
    fetch.mockImplementationOnce(async () =>
      json({ error: { code: 'INTERNAL', requestId: 'k3v9q1' } }, 500),
    );
    signedIn();
    open('/cuenta');
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toBe('Algo salió mal. Probá de nuevo.Código: k3v9q1');
    expect(document.title).toBe(APP_NAME);
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    await title('Tu cuenta');
  });

  it('FUN-A8: sin red lo dice, en vez de quedar cargando', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    fetch.mockRejectedValue(new TypeError('Failed to fetch'));
    open('/cuenta');
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toBe('Sin conexión. Revisá tu señal y probá de nuevo.');
    vi.restoreAllMocks();
  });

  it('una sesión que venció durante una consulta pide ingresar', async () => {
    signedIn();
    const { queryClient, address } = open('/mis-ventas');
    await title('Mis ventas');
    fetch.mockImplementation(async () => json({ error: { code: 'UNAUTHENTICATED' } }, 401));
    await act(async () => {
      const { request } = await import('./api/client.ts');
      await queryClient
        .fetchQuery({ queryKey: ['mine'], queryFn: () => request('/api/my/listings') })
        .catch(() => {});
    });
    await title('Ingresar');
    expect(address()).toBe('/ingresar?volver=%2Fmis-ventas');
  });
});

describe('sin conexión', () => {
  afterEach(() => vi.restoreAllMocks());

  it('FUN-A8: avisa al perder la señal, sin tocar la pantalla, y se va al volver', async () => {
    open('/');
    const heading = await title('Explorar');
    const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    act(() => void window.dispatchEvent(new Event('offline')));
    screen.getByText('Sin conexión. Revisá tu señal y probá de nuevo.');
    expect(heading.isConnected).toBe(true);

    online.mockReturnValue(true);
    act(() => void window.dispatchEvent(new Event('online')));
    expect(screen.queryByText(/Sin conexión/)).toBeNull();
  });
});

describe('pantalla que se rompe', () => {
  it('FUN-A10: no muestra nada técnico y la navegación sigue ahí', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const [root] = routes;
    const [content] = root?.children ?? [];
    const router = createMemoryRouter(
      [
        { ...root, children: [{ ...content, children: [{ path: '/', Component: Broken }] }] },
      ] as typeof routes,
      { initialEntries: ['/'] },
    );
    render(<App router={router} queryClient={createQueryClient()} />);
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toBe('Algo salió mal. Probá de nuevo.');
    expect(document.body.textContent).not.toContain('undefined');
    expect(screen.getAllByRole('navigation').length).toBeGreaterThan(0);
    vi.restoreAllMocks();
  });
});
