import { type Search, searchEntries } from '@bas/shared';
import type { InfiniteData, UseInfiniteQueryResult } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { describeError } from '../api/client.ts';
import type { ListingPage } from '../api/listings.ts';
import { Button } from '../components/Button.tsx';
import { buttonStyle } from '../components/buttonStyle.ts';
import { ListingCard } from '../components/ListingCard.tsx';
import { EmptyState, ErrorState, LoadingState, Skeleton } from '../components/States.tsx';

const GRID =
  'grid grid-cols-2 gap-x-3.5 gap-y-6.5 md:grid-cols-[repeat(auto-fill,minmax(min(15rem,100%),1fr))] md:gap-x-6 md:gap-y-10';

interface ExploreResultsProps {
  search: Search;
  listings: UseInfiniteQueryResult<InfiniteData<ListingPage>>;
  onShowAll: () => void;
}

export function ExploreResults({ search, listings, onShowAll }: ExploreResultsProps) {
  const { data, error, isPlaceholderData, isFetchingNextPage } = listings;
  const list = useRef<HTMLUListElement>(null);
  const more = useRef<HTMLButtonElement>(null);
  /** Cuántas había al pedir más. */
  const shown = useRef<number | null>(null);
  const items = data?.pages.flatMap((page) => page.items) ?? [];

  // Con teclado se sigue desde la primera nueva, no desde el final de la página.
  useEffect(() => {
    if (shown.current === null || items.length <= shown.current) return;
    const next = list.current?.querySelectorAll('a')[shown.current];
    shown.current = null;
    const { activeElement } = document;
    if (activeElement === document.body || activeElement === more.current)
      next?.focus({ preventScroll: true });
  }, [items.length]);

  const loadMore = () => {
    shown.current = items.length;
    void listings.fetchNextPage();
  };

  const [first] = data?.pages ?? [];
  if (!first) {
    return error ? (
      <ErrorState {...describeError(error)} onRetry={() => void listings.refetch()} />
    ) : (
      <LoadingListings />
    );
  }

  if (first.total === 0) {
    // Sin contar el orden ni la moneda, no se pidió nada: no hay ninguna en el sitio.
    const askedForAll = searchEntries({ ...search, sort: 'recent', currency: null }).length === 0;
    return askedForAll && first.otherCurrencyTotal === 0 ? (
      <EmptyState
        title="Todavía no hay publicaciones."
        action={
          <Link to="/vender" className={buttonStyle()}>
            Vender
          </Link>
        }
      >
        Sé el primero en vender.
      </EmptyState>
    ) : (
      <EmptyState
        title="No hay publicaciones con esa búsqueda."
        action={
          <Button variant="secondary" onClick={onShowAll}>
            Ver todo
          </Button>
        }
      >
        Probá con otra palabra o mirá todas las categorías.
      </EmptyState>
    );
  }

  // Sale del total y no de lo que ya llegó: así traer más no cambia lo de arriba.
  const hasFeatured = first.total > 2 && first.total % 2 === 1;

  return (
    <div aria-busy={isPlaceholderData} className="flex flex-col gap-8">
      <ul
        ref={list}
        className={`${GRID} transition-opacity duration-150 ${isPlaceholderData ? 'opacity-60' : ''}`}
      >
        {items.map((listing, position) => (
          <ListingCard
            key={listing.shortId}
            listing={listing}
            position={position}
            featured={hasFeatured && position === 0}
          />
        ))}
      </ul>
      {listings.isFetchNextPageError ? (
        <ErrorState {...describeError(error)} onRetry={loadMore} />
      ) : (
        listings.hasNextPage && (
          <Button
            ref={more}
            variant="secondary"
            pending={isFetchingNextPage}
            onClick={loadMore}
            className="self-center"
          >
            Ver más
          </Button>
        )
      )}
    </div>
  );
}

const LoadingListings = () => (
  <LoadingState label="Cargando publicaciones">
    <div className={GRID}>
      {[0, 1, 2, 3, 4, 5].map((card) => (
        <div key={card} className="flex flex-col gap-2.5">
          <Skeleton className="aspect-square rounded-photo" />
          <Skeleton className="h-6 w-1/2" />
          <Skeleton className="h-10" />
        </div>
      ))}
    </div>
  </LoadingState>
);
