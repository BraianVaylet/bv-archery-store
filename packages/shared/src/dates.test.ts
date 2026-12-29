import { describe, expect, it } from 'vitest';
import { formatRelativeDate } from './dates.ts';

/** Las horas llevan -03:00 para que el test diga la hora que vería una persona en Argentina. */
const at = (local: string) => new Date(`${local}-03:00`);

describe('FUN-A13: fechas relativas', () => {
  const now = at('2026-12-29T15:00:00');

  it.each([
    ['2026-12-29T00:00:00', 'Hoy'],
    ['2026-12-28T23:59:59', 'Ayer'],
    ['2026-12-28T00:00:00', 'Ayer'],
    ['2026-12-27T23:59:59', 'Hace 2 días'],
    ['2026-11-29T10:00:00', 'Hace 30 días'],
    ['2026-11-28T23:59:59', '28/11/2026'],
    ['2026-03-05T10:00:00', '05/03/2026'],
  ])('%s es «%s»', (date, expected) => {
    expect(formatRelativeDate(at(date), now)).toBe(expected);
  });

  it('el día cambia a la medianoche de Argentina, no a la de UTC', () => {
    const published = at('2026-12-28T22:30:00');
    expect(formatRelativeDate(published, at('2026-12-28T23:59:00'))).toBe('Hoy');
    expect(formatRelativeDate(published, at('2026-12-29T00:01:00'))).toBe('Ayer');
  });

  it('cruza el fin de año', () => {
    expect(formatRelativeDate(at('2026-12-31T23:00:00'), at('2027-01-01T00:30:00'))).toBe('Ayer');
  });

  it('un reloj apenas atrasado no muestra una fecha futura', () => {
    expect(formatRelativeDate(at('2026-12-30T00:01:00'), at('2026-12-29T23:59:00'))).toBe('Hoy');
  });
});
