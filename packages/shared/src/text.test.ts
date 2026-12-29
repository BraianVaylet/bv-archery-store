import { describe, expect, it } from 'vitest';
import { cleanLine, cleanText, textLength, truncate } from './text.ts';

const RTL = '\u202e';
const ZERO_WIDTH = '\u200b';
const HANGUL_FILLER = '\u3164';

describe('cleanLine: textos de un renglón', () => {
  it.each([
    ['espacios de más', '  Mira   Shibuya ', 'Mira Shibuya'],
    ['saltos y tabulaciones', 'Mira\r\n\tShibuya', 'Mira Shibuya'],
    ['texto invertido', `Ana${RTL}olos`, 'Anaolos'],
    ['caracteres de ancho cero', `Mi${ZERO_WIDTH}ra`, 'Mira'],
    ['una marca de orden de bytes', 'Mi\ufeffra', 'Mira'],
    ['un nombre que parece vacío', HANGUL_FILLER.repeat(3), ''],
    ['otro nombre que parece vacío, en braille', '\u2800\u2800', ''],
    ['un carácter nulo, que Postgres rechaza', 'Mira\0', 'Mira'],
    ['medio emoji', 'Arco \ud83c', 'Arco'],
    ['acentos sueltos', 'Mira U\u0301ltima', 'Mira Última'],
  ])('saca %s', (_, input, expected) => {
    expect(cleanLine(input)).toBe(expected);
  });

  it.each(['<script>alert(1)</script>', '"><img src=x>', "100% d'Artagnan & cía", 'Flechas 🏹 ❤️'])(
    'no toca %s',
    (input) => {
      expect(cleanLine(input)).toBe(input);
    },
  );
});

describe('cleanText: textos de varios renglones', () => {
  it('PUB-A7: respeta los saltos de línea', () => {
    expect(cleanText('  Uso:\r\n\r\n- poco  \n- cuidado\0 ')).toBe('Uso:\n\n- poco\n- cuidado');
  });

  it('un texto que solo tiene invisibles queda vacío', () => {
    expect(cleanText(`${ZERO_WIDTH}\n${RTL}\n`)).toBe('');
  });
});

describe('largo de un texto', () => {
  it('un emoji cuenta uno, igual que en la base', () => {
    expect('🏹🏹🏹'.length).toBe(6);
    expect(textLength('🏹🏹🏹')).toBe(3);
  });

  it('recortar no parte un emoji', () => {
    expect(truncate('ab🏹cd', 3)).toBe('ab🏹');
    expect(truncate('ab', 3)).toBe('ab');
  });
});
