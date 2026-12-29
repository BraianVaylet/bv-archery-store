import {
  CATEGORIES,
  CONDITIONS,
  CURRENCIES,
  codesOf,
  DISCIPLINES,
  HANDS,
  PROVINCES,
} from '../catalog.ts';
import { idParam, shortIdParam } from './listing.ts';
import { score } from './rating.ts';
import { z } from './zod.ts';

/**
 * Lo que ve cualquiera. Las rutas responden con `esquema.parse(datos)`: un campo que no figura
 * acá se descarta, aunque el repositorio lo haya traído. Un test revisa que ninguno sea privado.
 */

const date = z.iso.datetime();
const count = z.int().min(0);
const nextCursor = z.string().nullable();

export const errorBody = z.object({
  error: z.object({
    code: z.string(),
    fields: z.record(z.string(), z.string()).optional(),
    requestId: z.string(),
  }),
});

export const photo = z.object({ id: idParam, width: z.int(), height: z.int() });
export const price = z.object({ amount: z.int(), currency: z.enum(CURRENCIES) });

export const listingCard = z.object({
  shortId: shortIdParam,
  title: z.string(),
  price,
  condition: z.enum(codesOf(CONDITIONS)).nullable(),
  province: z.enum(codesOf(PROVINCES)),
  city: z.string(),
  cover: photo,
  publishedAt: date,
});

export const listingPage = z.object({
  items: z.array(listingCard),
  nextCursor,
  total: count,
  /** Cuántas quedaron afuera por estar en la otra moneda. */
  otherCurrencyTotal: count,
});

export const sellerStats = z.object({
  average: z.number().min(1).max(5).nullable(),
  ratings: count,
  byScore: z.object({ 1: count, 2: count, 3: count, 4: count, 5: count }),
  sales: count,
  listings: count,
});

export const listingDetail = z.object({
  ...listingCard.omit({ cover: true }).shape,
  status: z.enum(['active', 'sold']),
  description: z.string(),
  photos: z.array(photo),
  category: z.enum(codesOf(CATEGORIES)).nullable(),
  disciplines: z.array(z.enum(codesOf(DISCIPLINES))),
  hand: z.enum(codesOf(HANDS)).nullable(),
  brand: z.string().nullable(),
  model: z.string().nullable(),
  year: z.int().nullable(),
  extras: z.array(z.object({ name: z.string(), value: z.string() })),
  seller: z.object({ id: idParam, displayName: z.string(), stats: sellerStats }),
  isOwner: z.boolean(),
});

export const brandList = z.object({
  items: z.array(z.object({ name: z.string(), count })),
});

export const sellerProfile = z.object({
  id: idParam,
  displayName: z.string(),
  memberSince: date,
  /** De su última publicación: puede no tener ninguna. */
  province: z.enum(codesOf(PROVINCES)).nullable(),
  city: z.string().nullable(),
  stats: sellerStats,
});

export const sellerListings = z.object({ items: z.array(listingCard), nextCursor });

export const sellerRatings = z.object({
  items: z.array(
    z.object({
      score,
      comment: z.string().nullable(),
      /** «Carla M.». Nulo si borró su cuenta. */
      raterName: z.string().nullable(),
      listingTitle: z.string(),
      createdAt: date,
    }),
  ),
  nextCursor,
});

export const ratingLinkInfo = z.object({
  state: z.enum(['open', 'own', 'used', 'expired']),
  sellerName: z.string(),
  listingTitle: z.string(),
});
