import { SCORES } from '../catalog.ts';
import { LIMITS } from '../limits.ts';
import { optionalText } from './fields.ts';
import { z } from './zod.ts';

export const score = z.literal(Object.keys(SCORES).map(Number) as (keyof typeof SCORES)[]);

export const ratingInput = z.strictObject({
  score,
  comment: optionalText(LIMITS.rating.commentMax),
});

export type RatingInput = z.infer<typeof ratingInput>;
