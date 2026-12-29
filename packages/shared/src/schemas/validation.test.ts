import { describe, expect, it } from 'vitest';
import { fieldErrors } from './validation.ts';
import { z } from './zod.ts';

describe('errores por campo', () => {
  it('un cuerpo que no es un objeto', () => {
    const { error } = z.strictObject({ a: z.string() }).safeParse('hola');
    expect(error && fieldErrors(error)).toEqual({ '': 'INVALID' });
  });

  it('informa el primer error de cada campo', () => {
    const schema = z.strictObject({
      a: z
        .string()
        .refine(() => false, 'TOO_SHORT')
        .refine(() => false, 'HAS_LINK'),
    });
    const { error } = schema.safeParse({ a: 'x' });
    expect(error && fieldErrors(error)).toEqual({ a: 'TOO_SHORT' });
  });

  it('un nombre de campo malicioso no toca el prototipo', () => {
    const { error } = z.strictObject({}).safeParse(JSON.parse('{"constructor":1,"toString":2}'));
    const fields = error ? fieldErrors(error) : {};
    expect(Object.keys(fields)).toEqual(['constructor', 'toString']);
    expect(Object.getPrototypeOf(fields)).toBe(Object.prototype);
  });

  it('Zod no genera código en el momento: la CSP lo bloquearía', () => {
    expect(z.config().jitless).toBe(true);
  });
});
