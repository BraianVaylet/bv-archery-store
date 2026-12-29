import { SORTS, type Sort } from '@bas/shared';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useRef } from 'react';
import { Link, useLocation } from 'react-router';
import { listingsQuery } from '../api/listings.ts';
import { CategoryStrip } from '../components/CategoryStrip.tsx';
import { FilterIcon } from '../components/icons.tsx';
import { listingCount } from '../components/listingCount.ts';
import { PageTitle } from '../components/Page.tsx';
import { SearchBox } from '../components/SearchBox.tsx';
import { useSearch } from '../hooks/useSearch.ts';
import { ExploreResults } from './ExploreResults.tsx';

/** EXP-A15 */
const SORT_LABELS: Record<Sort, string> = {
  recent: 'Más recientes',
  price_asc: 'Menor precio',
  price_desc: 'Mayor precio',
};

export function Explore() {
  const { search, change, clear } = useSearch();
  const { search: address } = useLocation();
  const summary = useRef<HTMLDivElement>(null);
  const listings = useInfiniteQuery(listingsQuery(search));
  const [first] = listings.data?.pages ?? [];

  const showAll = () => {
    clear();
    // El botón se va con la lista vacía: el foco queda en la cuenta de lo que se ve ahora.
    summary.current?.focus({ preventScroll: true });
  };

  return (
    <>
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between md:gap-12">
        <PageTitle>Equipo de arquería, de arquero a arquero</PageTitle>
        <div className="flex gap-2.5 md:w-full md:max-w-phone md:shrink-0 lg:shrink">
          <SearchBox
            value={search.q}
            // Buscar se deshace con «Atrás»; corregir lo buscado, no: sería un paso por palabra.
            onSearch={(q) => change({ q }, { replace: search.q !== null })}
          />
          <Link
            to={{ pathname: '/filtros', search: address }}
            aria-label="Filtrar publicaciones"
            className="flex size-13 shrink-0 items-center justify-center rounded-pill bg-text text-surface md:hidden"
          >
            <FilterIcon />
          </Link>
        </div>
      </div>
      <CategoryStrip value={search.category} onChange={(category) => change({ category })} />
      <section aria-label="Publicaciones" className="flex flex-col gap-4">
        <div className="flex min-h-control items-center justify-between gap-3">
          <div ref={summary} aria-live="polite" tabIndex={-1}>
            {first && <h2 className="font-medium">{listingCount(first.total)}</h2>}
          </div>
          <select
            aria-label="Ordenar"
            value={search.sort}
            onChange={(event) => change({ sort: event.target.value as Sort })}
            className="min-h-control cursor-pointer bg-surface text-right font-medium text-link"
          >
            {SORTS.map((sort) => (
              <option key={sort} value={sort}>
                {SORT_LABELS[sort]}
              </option>
            ))}
          </select>
        </div>
        <ExploreResults search={search} listings={listings} onShowAll={showAll} />
      </section>
    </>
  );
}
