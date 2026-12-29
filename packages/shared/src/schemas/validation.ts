import type { FieldCode } from '../errors.ts';
import type { z } from './zod.ts';

/** El primer error de cada campo, con la forma de `error.fields`: `{ 'price.amount': 'INVALID' }`. */
export function fieldErrors(error: z.ZodError): Record<string, FieldCode> {
  const fields = new Map<string, FieldCode>();
  for (const issue of error.issues) {
    const keys = issue.code === 'unrecognized_keys' ? issue.keys : [];
    const paths = keys.length > 0 ? keys.map((key) => [...issue.path, key]) : [issue.path];
    for (const path of paths) {
      const field = path.join('.');
      if (!fields.has(field)) fields.set(field, issue.message as FieldCode);
    }
  }
  return Object.fromEntries(fields);
}
