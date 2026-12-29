import { idParam, shortIdParam } from './listing.ts';
import { listingDetail, photo, price } from './public.ts';
import { score } from './rating.ts';
import { z } from './zod.ts';

/** Lo que ve solo el dueño de la sesión. Es el único lugar donde sale un correo o un celular. */

const date = z.iso.datetime();

export const session = z.object({
  user: z.object({ id: idParam, displayName: z.string(), email: z.string() }).nullable(),
});

export const uploadedPhoto = photo;

export const savedListing = z.object({ id: idParam, shortId: shortIdParam });

export const myListings = z.object({
  items: z.array(
    z.object({
      id: idParam,
      shortId: shortIdParam,
      title: z.string(),
      price,
      cover: photo,
      status: listingDetail.shape.status,
      /** Oculta por moderación (MOD-A5). */
      isHidden: z.boolean(),
      publishedAt: date,
      /** Nula si está a la venta. */
      rating: z
        .discriminatedUnion('state', [
          z.object({ state: z.literal('pending') }),
          z.object({ state: z.literal('expired') }),
          z.object({ state: z.literal('rated'), score }),
        ])
        .nullable(),
    }),
  ),
});

/** Para completar el formulario de edición. */
export const myListing = z.object({
  id: idParam,
  ...listingDetail.omit({ seller: true, isOwner: true }).shape,
  phone: z.string(),
  isHidden: z.boolean(),
});

export const myContact = z.object({ phone: z.string().nullable() });
export const soldListing = z.object({ ratingUrl: z.url() });
export const myRatingLink = z.object({ url: z.url(), expiresAt: date });
