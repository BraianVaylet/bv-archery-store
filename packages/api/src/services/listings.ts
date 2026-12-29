import { type Hand, LIMITS, type Search } from '@bas/shared';
import type { brandList, listingPage } from '@bas/shared/schemas';
import { type Database, withUser } from '../repositories/database.ts';
import {
  countListings,
  findBrands,
  findListings,
  type ListingFilters,
} from '../repositories/listings.ts';
import { decodeCursor, encodeCursor } from './cursor.ts';

type ListingPage = ReturnType<typeof listingPage.parse>;
type BrandList = ReturnType<typeof brandList.parse>;

export interface Listings {
  search(search: Search): Promise<ListingPage>;
  brands(): Promise<BrandList>;
}

/** EXP-A8: lo que sirve para las dos manos sirve para cualquiera. */
const withBoth = (hands: Hand[]): Hand[] =>
  hands.length > 0 ? [...new Set<Hand>([...hands, 'both'])] : [];

const filtersOf = ({ q, hand, ...rest }: Search): ListingFilters => ({
  ...rest,
  words: q?.split(' ') ?? null,
  similarity: LIMITS.search.typoSimilarity,
  hand: withBoth(hand),
});

export const createListings = (db: Database): Listings => ({
  // Sin decir quién pide: una publicación propia y oculta tampoco tiene que aparecer.
  async search(search) {
    const { sort, cursor } = search;
    const { pageSize } = LIMITS.search;
    const after = cursor === null ? null : decodeCursor(sort, cursor);
    const filters = filtersOf(search);

    return withUser(db, null, async (tx) => {
      const rows = await findListings(tx, filters, { sort, after, limit: pageSize + 1 });
      const totals = await countListings(tx, filters);
      const page = rows.slice(0, pageSize);
      const last = rows.length > pageSize ? page.at(-1) : undefined;
      return {
        items: page.map(({ position, publishedAt, ...card }) => ({
          ...card,
          publishedAt: publishedAt.toISOString(),
        })),
        nextCursor: last ? encodeCursor(sort, last.position) : null,
        ...totals,
      };
    });
  },
  brands: () => withUser(db, null, async (tx) => ({ items: await findBrands(tx) })),
});
