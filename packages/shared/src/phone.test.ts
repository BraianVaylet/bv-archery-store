import { describe, expect, it } from 'vitest';
import { normalizePhone } from './phone.ts';

describe('PUB-A10: celular argentino, sin 15', () => {
  it.each([
    ['2914567890'],
    ['291 456-7890'],
    ['(0291) 456 7890'],
    ['+54 9 291 4567890'],
    ['+54 291 4567890'],
    ['54 9 291 4567890'],
    ['0054 9 291 4567890'],
    ['+5492914567890'],
    ['291.456.7890'],
    ['  291 456–7890 '],
  ])('%s', (input) => {
    expect(normalizePhone(input)).toBe('+5492914567890');
  });

  it('pegado desde un contacto de WhatsApp, con marcas de dirección invisibles', () => {
    expect(normalizePhone('\u202a+54 9 291 456\u20117890\u202c')).toBe('+5492914567890');
  });

  it('códigos de área de 2 y de 4 dígitos', () => {
    expect(normalizePhone('11 2345-6789')).toBe('+5491123456789');
    expect(normalizePhone('02202 45-6789')).toBe('+5492202456789');
  });
});

describe('PUB-A10: celular argentino, con 15', () => {
  it.each([
    ['0291 15 456-7890', '+5492914567890', 'código de área de 3'],
    ['11 15 2345-6789', '+5491123456789', 'código de área de 2'],
    ['02202 15 45-6789', '+5492202456789', 'código de área de 4'],
    ['+54 9 291 15 456-7890', '+5492914567890', 'con 9 y 15 a la vez'],
    ['291 15 154-5678', '+5492911545678', 'el número también empieza con 15'],
    ['0221 15 515-1515', '+5492215151515', 'el número repite 15'],
  ])('%s → %s (%s)', (input, expected) => {
    expect(normalizePhone(input)).toBe(expected);
  });
});

describe('PUB-A10: lo que se rechaza', () => {
  it.each([
    ['', 'vacío'],
    ['   ', 'solo espacios'],
    ['291 456-789', 'falta un dígito'],
    ['291 456-78901', 'sobra un dígito'],
    ['456-7890', 'sin código de área'],
    ['15 456-7890', 'con 15 y sin código de área'],
    ['291 99 456-7890', 'doce dígitos sin el 15 en su lugar'],
    ['29 15 1456-7890', '15 después de un código de área que no existe'],
    ['+598 91 234 567', 'de Uruguay'],
    ['+1 202 555 0143', 'de Estados Unidos'],
    ['291 456-7890 int 2', 'con letras'],
    ['291 456-7890 / 291 456-7891', 'dos números'],
    ['0000000000', 'código de área inexistente'],
    ['2914567+890', 'un + en el medio'],
    ['٢٩١٤٥٦٧٨٩٠', 'dígitos de otro alfabeto'],
  ])('%s (%s)', (input) => {
    expect(normalizePhone(input)).toBeNull();
  });
});
