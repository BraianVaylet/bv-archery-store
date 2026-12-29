import { CONDITIONS, formatPrice, listingPath } from '@bas/shared';
import { Link } from 'react-router';
import type { Listing } from '../api/listings.ts';

/** Las que entran en la primera pantalla de un celular. */
const EAGER_PHOTOS = 4;

interface ListingCardProps {
  listing: Listing;
  /** Lugar en la lista, desde 0: las primeras fotos no esperan a que se acerque la pantalla. */
  position: number;
  /** En el celular ocupa las dos columnas. */
  featured?: boolean;
}

export function ListingCard({ listing, position, featured = false }: ListingCardProps) {
  const { cover, price, title, condition, city } = listing;
  const photo = (variant: 'thumb' | 'full') => `/media/${cover.id}/${variant}`;

  return (
    <li
      className={`group relative flex min-w-0 flex-col gap-2.5 ${featured ? 'max-md:col-span-2' : ''}`}
    >
      {/* El marco tiene la proporción fija: la foto no mueve nada al llegar. */}
      <div
        className={`overflow-hidden rounded-photo bg-surface-2 ${featured ? 'aspect-8/5 md:aspect-square' : 'aspect-square'}`}
      >
        <img
          src={photo('thumb')}
          {...(featured && {
            srcSet: `${photo('thumb')} 480w, ${photo('full')} 1600w`,
            sizes: '(width < 48rem) 100vw, 20rem',
          })}
          // El título está al lado: repetirlo acá lo haría leer dos veces.
          alt=""
          width={cover.width}
          height={cover.height}
          decoding="async"
          {...(position === 0 && { fetchPriority: 'high' })}
          {...(position >= EAGER_PHOTOS && { loading: 'lazy' })}
          className="size-full object-cover transition-transform duration-200 group-hover:scale-105"
        />
      </div>
      <div className="flex flex-col gap-0.5">
        <p className="font-bold font-display text-heading tabular-nums">{formatPrice(price)}</p>
        <h3 className="font-medium leading-snug">
          {/* El link cubre la tarjeta entera y su nombre es solo el título. */}
          <Link to={listingPath(listing)} className="after:absolute after:inset-0">
            {title}
          </Link>
        </h3>
        <p className="text-secondary text-text-muted">
          {[condition && CONDITIONS[condition], city].filter(Boolean).join(' · ')}
        </p>
      </div>
    </li>
  );
}
