import { type Search, SORTS, type Sort } from '@bas/shared';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useRef } from 'react';
import { Link, useLocation } from 'react-router';
import { listingsQuery } from '../api/listings.ts';
import { activeFilters, NO_FILTERS } from '../components/activeFilters.ts';
import { CategoryStrip } from '../components/CategoryStrip.tsx';
import { FilterFields } from '../components/FilterFields.tsx';
import { CloseIcon, FilterIcon } from '../components/icons.tsx';
import { listingCount } from '../components/listingCount.ts';
import { OtherCurrencyNotice } from '../components/OtherCurrencyNotice.tsx';
import { PageTitle } from '../components/Page.tsx';
import { SearchBox } from '../components/SearchBox.tsx';
import { useMediaQuery } from '../hooks/useMediaQuery.ts';
import { useSearch } from '../hooks/useSearch.ts';
import { ExploreResults } from './ExploreResults.tsx';
import type { FiltersState } from './Filters.tsx';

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
  const placed = activeFilters(search);
  // El `lg` de Tailwind. En el celular el panel no se monta: pediría las marcas para nada.
  const hasPanel = useMediaQuery('(width >= 64rem)');

  // Lo que se tocó se va de la pantalla: el foco queda en la cuenta de lo que se ve ahora.
  const focusSummary = () => summary.current?.focus({ preventScroll: true });
  const showAll = () => {
    clear();
    focusSummary();
  };
  const changeAndLeave = (changes: Partial<Search>) => {
    change(changes);
    focusSummary();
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
            state={{ from: address } satisfies FiltersState}
            aria-label={filterLabel(placed.length)}
            className="relative flex size-13 shrink-0 items-center justify-center rounded-pill bg-text text-surface lg:hidden"
          >
            <FilterIcon />
            {placed.length > 0 && (
              <span className="absolute -top-1 -right-1 flex h-6 min-w-6 items-center justify-center rounded-pill border-2 border-surface bg-accent px-1 font-bold text-secondary text-text">
                {placed.length}
              </span>
            )}
          </Link>
        </div>
      </div>
      <CategoryStrip value={search.category} onChange={(category) => change({ category })} />
      <div className="flex gap-10">
        {hasPanel && (
          <section aria-label="Filtros" className="w-72 shrink-0">
            <FilterFields search={search} onChange={change} />
          </section>
        )}
        <section aria-label="Publicaciones" className="flex min-w-0 flex-1 flex-col gap-4">
          <div>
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
            {hasPanel && placed.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                {placed.map(({ label, without }) => (
                  <button
                    key={label}
                    type="button"
                    aria-label={`Quitar ${label}`}
                    onClick={() => changeAndLeave(without)}
                    className="inline-flex min-h-control cursor-pointer items-center gap-2 rounded-pill bg-selected px-4"
                  >
                    {label}
                    <CloseIcon className="size-4" />
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => changeAndLeave(NO_FILTERS)}
                  className="min-h-control cursor-pointer px-2 font-bold text-link"
                >
                  Limpiar
                </button>
              </div>
            )}
            <OtherCurrencyNotice page={first} onChange={changeAndLeave} />
          </div>
          <ExploreResults listings={listings} onShowAll={showAll} />
        </section>
      </div>
    </>
  );
}

function filterLabel(count: number): string {
  if (count === 0) return 'Filtrar publicaciones';
  return `Filtrar publicaciones, ${count} ${count === 1 ? 'filtro puesto' : 'filtros puestos'}`;
}
