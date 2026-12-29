import * as z from 'zod';
import type { FieldCode } from '../errors.ts';

type Issue = Parameters<z.core.$ZodErrorMap>[0];

function codeOf(issue: Issue): FieldCode {
  if (issue.input === undefined) return 'REQUIRED';
  if (issue.code === 'unrecognized_keys') return 'UNKNOWN';
  if (issue.code === 'too_small' && issue.origin === 'array') return 'REQUIRED';
  if (issue.code === 'too_big' && issue.origin === 'array') return 'TOO_MANY';
  return 'INVALID';
}

/**
 * Todos los esquemas importan `z` desde acá, para que esto corra antes que ellos.
 * `jitless`: Zod arma código con `new Function` y la CSP lo bloquea.
 * El mensaje de cada error es un `FieldCode`.
 */
z.config({ jitless: true, customError: codeOf });

export { z };
