import { describe, expect, it } from 'vitest';
import {
  deleteAccountInput,
  emailInput,
  loginInput,
  registerInput,
  resetInput,
  updateAccountInput,
  verifyInput,
} from './account.ts';
import { fieldErrors } from './validation.ts';

const register = {
  displayName: 'Ana Pérez',
  email: 'ana@ejemplo.test',
  password: 'una frase larga',
  acceptTerms: true,
};

const errorsOf = (schema: typeof registerInput, input: unknown) => {
  const { error } = schema.safeParse(input);
  return error ? fieldErrors(error) : {};
};

describe('crear cuenta', () => {
  it('CTA-A1: nombre, correo y contraseña', () => {
    expect(registerInput.parse(register)).toEqual(register);
  });

  it('`Ana@Mail.com ` y `ana@mail.com` son la misma cuenta', () => {
    expect(emailInput.parse({ email: ' Ana@Ejemplo.TEST ' }).email).toBe('ana@ejemplo.test');
  });

  it.each([
    ['', 'REQUIRED'],
    ['A', 'TOO_SHORT'],
    ['A\u200b\u200b', 'TOO_SHORT'],
    ['\u3164\u3164\u3164', 'REQUIRED'],
    ['x'.repeat(41), 'TOO_LONG'],
    [7, 'INVALID'],
    [undefined, 'REQUIRED'],
  ])('nombre %j: %s', (displayName, code) => {
    expect(errorsOf(registerInput, { ...register, displayName })).toEqual({ displayName: code });
  });

  it.each([
    ['', 'REQUIRED'],
    ['sin-arroba', 'INVALID'],
    ['a@b', 'INVALID'],
    ['ana@ejemplo.test\nbcc: otra@ejemplo.test', 'INVALID'],
    [`${'x'.repeat(250)}@ejemplo.test`, 'INVALID'],
  ])('correo %j: %s', (email, code) => {
    expect(errorsOf(registerInput, { ...register, email })).toEqual({ email: code });
  });

  it.each([
    ['1234567', 'TOO_SHORT'],
    ['x'.repeat(73), 'TOO_LONG'],
    ['ñ'.repeat(37), 'TOO_LONG'],
    ['', 'REQUIRED'],
  ])('CTA-A2: contraseña %j: %s', (password, code) => {
    expect(errorsOf(registerInput, { ...register, password })).toEqual({ password: code });
  });

  it.each(['        ', 'x'.repeat(72), 'ñ'.repeat(36), ' con espacios '])(
    'CTA-A2: la contraseña %j se acepta y no se toca',
    (password) => {
      expect(registerInput.parse({ ...register, password }).password).toBe(password);
    },
  );

  it.each([false, 'true', undefined])('CTA-A5: aceptar los términos no puede ser %j', (value) => {
    expect(errorsOf(registerInput, { ...register, acceptTerms: value })).toEqual({
      acceptTerms: 'REQUIRED',
    });
  });

  it('un campo de más se rechaza y se nombra', () => {
    expect(errorsOf(registerInput, { ...register, role: 'admin' })).toEqual({ role: 'UNKNOWN' });
  });

  it('informa todos los campos con error a la vez', () => {
    expect(errorsOf(registerInput, {})).toEqual({
      displayName: 'REQUIRED',
      email: 'REQUIRED',
      password: 'REQUIRED',
      acceptTerms: 'REQUIRED',
    });
  });
});

describe('código por correo', () => {
  const input = { email: 'ana@ejemplo.test', code: '012345' };

  it('CTA-A6: seis dígitos, también si se pegan con espacios', () => {
    expect(verifyInput.parse({ ...input, code: ' 012 345 ' }).code).toBe('012345');
  });

  it.each(['12345', '1234567', '12345a', '１２３４５６', ''])('%j no es un código', (code) => {
    expect(verifyInput.safeParse({ ...input, code }).success).toBe(false);
  });

  it('CTA-A14: la contraseña nueva cumple las mismas reglas', () => {
    expect(resetInput.safeParse({ ...input, password: '1234567' }).success).toBe(false);
    expect(resetInput.parse({ ...input, password: '12345678' }).password).toBe('12345678');
  });
});

describe('ingresar y administrar la cuenta', () => {
  it('CTA-A9: una contraseña corta no se distingue de una incorrecta', () => {
    expect(loginInput.safeParse({ email: 'ana@ejemplo.test', password: 'x' }).success).toBe(true);
  });

  it('CTA-A15: se puede cambiar el nombre y nada más', () => {
    expect(updateAccountInput.parse({ displayName: ' Ana ' })).toEqual({ displayName: 'Ana' });
    expect(updateAccountInput.safeParse({ displayName: 'Ana', email: 'x@y.test' }).success).toBe(
      false,
    );
  });

  it('CTA-A17: borrar pide la contraseña', () => {
    expect(deleteAccountInput.safeParse({}).success).toBe(false);
    expect(deleteAccountInput.safeParse({ password: 'x' }).success).toBe(true);
  });
});
