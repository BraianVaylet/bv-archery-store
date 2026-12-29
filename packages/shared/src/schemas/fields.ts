import type { FieldCode } from '../errors.ts';
import { cleanLine, cleanText, textLength } from '../text.ts';
import { z } from './zod.ts';

interface Size {
  min?: number;
  max: number;
}

const sizeError = (text: string, { min = 0, max }: Size): FieldCode | null => {
  const length = textLength(text);
  if (min > 0 && length === 0) return 'REQUIRED';
  if (length < min) return 'TOO_SHORT';
  return length > max ? 'TOO_LONG' : null;
};

const sized = (clean: (text: string) => string, size: Size) =>
  z
    .string()
    .overwrite(clean)
    .superRefine((text, ctx) => {
      const error = sizeError(text, size);
      if (error) ctx.addIssue(error);
    });

export const line = (size: Size) => sized(cleanLine, size);
export const text = (size: Size) => sized(cleanText, size);

/** Vacío, nulo o ausente es lo mismo: sin cargar. */
const orNull = (schema: ReturnType<typeof sized>) =>
  schema
    .transform((value) => value || null)
    .nullable()
    .default(null);

export const optionalLine = (max: number) => orNull(line({ max }));
export const optionalText = (max: number) => orNull(text({ max }));
