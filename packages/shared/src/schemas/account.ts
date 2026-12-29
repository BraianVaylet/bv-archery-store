import { LIMITS } from '../limits.ts';
import { cleanLine } from '../text.ts';
import { line } from './fields.ts';
import { z } from './zod.ts';

/** Bytes en UTF-8. Acá no existe `TextEncoder`: el paquete compila sin tipos de Node ni navegador. */
const byteLength = (value: string) =>
  encodeURIComponent(value.toWellFormed()).replace(/%../g, '_').length;

const email = z
  .string()
  .overwrite((value) => cleanLine(value).toLowerCase())
  .min(1, 'REQUIRED')
  .pipe(z.email().max(LIMITS.email.max));

/** Tal cual se escribió: recortarla o limpiarla la cambiaría sin avisar. */
const password = z
  .string()
  .min(1, 'REQUIRED')
  .refine((value) => byteLength(value) <= LIMITS.password.maxBytes, 'TOO_LONG');

const newPassword = password.min(LIMITS.password.minLength, 'TOO_SHORT');

const code = z
  .string()
  .overwrite((value) => value.replace(/\s/g, ''))
  .regex(new RegExp(`^[0-9]{${LIMITS.code.digits}}$`));

const displayName = line(LIMITS.displayName);

export const registerInput = z.strictObject({
  displayName,
  email,
  password: newPassword,
  acceptTerms: z.literal(true, 'REQUIRED'),
});
export const verifyInput = z.strictObject({ email, code });
/** Reenviar el código y pedir la recuperación. */
export const emailInput = z.strictObject({ email });
export const loginInput = z.strictObject({ email, password });
export const resetInput = z.strictObject({ email, code, password: newPassword });
export const updateAccountInput = z.strictObject({ displayName });
export const deleteAccountInput = z.strictObject({ password });

export type RegisterInput = z.infer<typeof registerInput>;
