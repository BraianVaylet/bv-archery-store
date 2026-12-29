import {
  CATEGORIES,
  CONDITIONS,
  CURRENCIES,
  codesOf,
  DISCIPLINES,
  HANDS,
  PROVINCES,
} from '../catalog.ts';
import { argentineYear } from '../dates.ts';
import { LIMITS } from '../limits.ts';
import { normalizePhone } from '../phone.ts';
import { line, optionalLine, text } from './fields.ts';
import { z } from './zod.ts';

/** Con esquema, con `www.` o un dominio conocido. Una lista corta evita rechazar «X10.Nuevos». */
const LINK =
  /:\/\/|\bwww\.|[a-z0-9-]\.(?:com|net|org|info|biz|ar|uy|cl|br|es|me|ly|io|co|app|gg|tv|link|shop|store|site|online|xyz|club)\b/i;

export const idParam = z.uuid();
export const shortIdParam = z.string().regex(new RegExp(`^[A-Za-z0-9]{${LIMITS.shortId.length}}$`));

const photoIds = z
  .array(idParam)
  .min(LIMITS.photos.min)
  .max(LIMITS.photos.max)
  .refine((ids) => new Set(ids).size === ids.length, 'INVALID');

const phone = z
  .string()
  .trim()
  .min(1, 'REQUIRED')
  .transform((value, ctx) => {
    const normalized = normalizePhone(value);
    if (normalized) return normalized;
    ctx.addIssue('INVALID');
    return z.NEVER;
  });

const extra = z.strictObject({
  name: line({ min: 1, max: LIMITS.extras.nameMax }),
  value: line({ min: 1, max: LIMITS.extras.valueMax }),
});

/**
 * Lo que se manda al publicar y al editar: siempre la publicación completa.
 * Recibe la hora porque el año llega hasta el próximo y este paquete no tiene reloj.
 */
export const listingInputFor = (now: Date) =>
  z.strictObject({
    photoIds,
    title: line(LIMITS.title).refine((title) => !LINK.test(title), 'HAS_LINK'),
    description: text(LIMITS.description),
    price: z.strictObject({
      amount: z.int().min(LIMITS.price.min).max(LIMITS.price.max),
      currency: z.enum(CURRENCIES),
    }),
    province: z.enum(codesOf(PROVINCES)),
    city: line(LIMITS.city),
    phone,
    category: z.enum(codesOf(CATEGORIES)).nullable().default(null),
    disciplines: z
      .array(z.enum(codesOf(DISCIPLINES)))
      .transform((values) => [...new Set(values)])
      .default([]),
    condition: z.enum(codesOf(CONDITIONS)).nullable().default(null),
    hand: z.enum(codesOf(HANDS)).nullable().default(null),
    brand: optionalLine(LIMITS.brand.max),
    model: optionalLine(LIMITS.model.max),
    year: z
      .int()
      .min(LIMITS.year.min)
      .max(argentineYear(now) + 1)
      .nullable()
      .default(null),
    extras: z.array(extra).max(LIMITS.extras.max).default([]),
  });

export type ListingInput = z.infer<ReturnType<typeof listingInputFor>>;
