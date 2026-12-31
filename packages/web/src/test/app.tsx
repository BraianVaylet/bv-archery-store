import { render } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { vi } from 'vitest';
import { App } from '../App.tsx';
import type { Listing, ListingPage } from '../api/listings.ts';
import { createQueryClient } from '../api/queryClient.ts';
import { routes } from '../routes.tsx';

export const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

type Answer = ListingPage | Response | Promise<ListingPage>;

/** Una API de mentira para las búsquedas. Lo que no espera, falla. */
export function fakeApi() {
  const api = {
    answer: (_params: URLSearchParams, _signal: AbortSignal): Answer => listingPage([listing()]),
    brands: (): unknown => ({ items: [] }),
    /** Los parámetros de cada búsqueda, en orden. */
    asked: [] as string[],
    brandRequests: 0,
  };
  vi.stubGlobal('fetch', async (path: string, { signal }: { signal: AbortSignal }) => {
    const { pathname, search, searchParams } = new URL(path, 'http://a.test');
    let body: unknown;
    if (pathname === '/api/listings') {
      api.asked.push(decodeURIComponent(search));
      body = await api.answer(searchParams, signal);
    } else if (pathname === '/api/brands') {
      api.brandRequests++;
      body = api.brands();
    } else throw new Error(`Pedido inesperado: ${path}`);
    return body instanceof Response ? body : json(body);
  });
  return api;
}
export type FakeApi = ReturnType<typeof fakeApi>;

/** Una pantalla en la que entra todo. Se deshace con `vi.unstubAllGlobals`. */
export const onDesktop = () =>
  vi.stubGlobal('matchMedia', () => ({
    matches: true,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));

/** La app entera, parada en una dirección. */
export function openApp(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const queryClient = createQueryClient();
  const { container } = render(<App router={router} queryClient={queryClient} />);
  const address = () => router.state.location.pathname + router.state.location.search;
  return { router, queryClient, address, container };
}

export const listing = (changes: Partial<Listing> = {}): Listing => ({
  shortId: 'aB3dE6gH9j',
  title: 'Mira Shibuya Ultima',
  price: { amount: 285000, currency: 'ARS' },
  condition: 'used',
  province: 'B',
  city: 'Bahía Blanca',
  cover: { id: '3f1e9a52-7b0c-4c55-9d3e-0a1b2c3d4e5f', width: 1600, height: 1200 },
  publishedAt: '2026-12-01T12:00:00.000Z',
  ...changes,
});

/** Publicaciones distintas: «Flechas 1», «Flechas 2»… */
export const listings = (count: number, from = 1) =>
  Array.from({ length: count }, (_, index) =>
    listing({
      shortId: `listing${String(from + index).padStart(3, '0')}`,
      title: `Flechas ${from + index}`,
    }),
  );

export const listingPage = (items: Listing[], changes: Partial<ListingPage> = {}): ListingPage => ({
  items,
  nextCursor: null,
  total: items.length,
  otherCurrencyTotal: 0,
  ...changes,
});
