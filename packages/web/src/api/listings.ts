import { type Search, searchEntries } from '@bas/shared';
import type { brandList, listingPage } from '@bas/shared/schemas';
import { infiniteQueryOptions, keepPreviousData, queryOptions } from '@tanstack/react-query';
import { request } from './client.ts';

export type ListingPage = ReturnType<typeof listingPage.parse>;
export type Listing = ListingPage['items'][number];

/** Lleva la búsqueda que contesta: mientras llega otra, lo que se ve sigue siendo de esta. */
export type FoundPage = ListingPage & { search: Search };

const MINUTE = 60_000;

const listingsPath = (search: Search) => {
  const params = new URLSearchParams(searchEntries(search)).toString();
  return params ? `/api/listings?${params}` : '/api/listings';
};

export const listingsQuery = (search: Search) => {
  // El cursor es de una página, no de la búsqueda: si vino en la dirección, no cuenta.
  const first = { ...search, cursor: null };
  return infiniteQueryOptions({
    queryKey: ['listings', listingsPath(first)],
    queryFn: async ({ pageParam, signal }): Promise<FoundPage> => ({
      ...(await request<ListingPage>(listingsPath({ ...first, cursor: pageParam }), { signal })),
      search: first,
    }),
    initialPageParam: null as string | null,
    getNextPageParam: ({ nextCursor }) => nextCursor,
    placeholderData: keepPreviousData,
    // «Atrás» vuelve al mismo punto mientras la lista siga guardada (FUN-A5).
    staleTime: 5 * MINUTE,
    gcTime: 30 * MINUTE,
  });
};

/** EXP-A10 */
export const brandsQuery = queryOptions({
  queryKey: ['brands'],
  queryFn: ({ signal }) => request<ReturnType<typeof brandList.parse>>('/api/brands', { signal }),
  staleTime: 5 * MINUTE,
});
