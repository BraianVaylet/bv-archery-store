import { useInfiniteQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { listingsQuery } from '../api/listings.ts';
import { activeFilters, NO_FILTERS } from '../components/activeFilters.ts';
import { Button } from '../components/Button.tsx';
import { FilterFields } from '../components/FilterFields.tsx';
import { CloseIcon } from '../components/icons.tsx';
import { listingCount } from '../components/listingCount.ts';
import { OtherCurrencyNotice } from '../components/OtherCurrencyNotice.tsx';
import { PageTitle } from '../components/Page.tsx';
import { useSearch } from '../hooks/useSearch.ts';

/** Lo que manda «Explorar» al abrir los filtros: la búsqueda que tenía. */
export interface FiltersState {
  from: string;
}

/** Los filtros en el celular (EXP-A11). Lo elegido vive en su propia dirección hasta aplicarlo. */
export function Filters() {
  const { search, change, currentAddress } = useSearch();
  const { search: address, state } = useLocation();
  const navigate = useNavigate();
  const [opened] = useState(address);
  const [first] = useInfiniteQuery(listingsQuery(search)).data?.pages ?? [];
  const from = (state as FiltersState | null)?.from;

  // Cada toque reemplaza al anterior: «Atrás» sale de la pantalla, no deshace de a uno.
  const update: typeof change = (changes) => change(changes, { replace: true });

  const goToList = (target: string) =>
    target === from ? navigate(-1) : navigate({ pathname: '/', search: target }, { replace: true });

  return (
    <div className="mx-auto flex w-full max-w-phone flex-col gap-6">
      <div className="grid min-h-control grid-cols-[1fr_auto_1fr] items-center">
        <button
          type="button"
          aria-label="Cerrar filtros"
          onClick={() => goToList(from ?? opened)}
          className="-ml-2.5 flex size-11 cursor-pointer items-center justify-center rounded-pill"
        >
          <CloseIcon />
        </button>
        <PageTitle look="heading">Filtros</PageTitle>
        {activeFilters(search).length > 0 && (
          <button
            type="button"
            onClick={() => update(NO_FILTERS)}
            className="min-h-control cursor-pointer justify-self-end px-2 font-bold text-link"
          >
            Limpiar
          </button>
        )}
      </div>
      <FilterFields
        search={search}
        onChange={update}
        priceNotice={<OtherCurrencyNotice page={first} onChange={update} />}
      />
      <div className="fixed inset-x-0 bottom-0 z-10 border-line border-t bg-surface px-4 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))] md:static md:border-t-0 md:px-0">
        <div aria-live="polite" className="mx-auto max-w-phone">
          <Button onClick={() => goToList(currentAddress())} className="w-full">
            {applyLabel(first?.total)}
          </Button>
        </div>
      </div>
    </div>
  );
}

function applyLabel(total: number | undefined): string {
  if (total === undefined) return 'Ver publicaciones';
  return total === 0 ? 'Ninguna publicación coincide' : `Ver ${listingCount(total)}`;
}
