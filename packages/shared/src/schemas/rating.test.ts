import { describe, expect, it } from 'vitest';
import { ratingInput } from './rating.ts';

describe('calificar', () => {
  it('CAL-A8: el comentario es opcional', () => {
    expect(ratingInput.parse({ score: 5 })).toEqual({ score: 5, comment: null });
    expect(ratingInput.parse({ score: 1, comment: ' \n ' }).comment).toBeNull();
    expect(ratingInput.parse({ score: 1, comment: 'Todo\nbien ' }).comment).toBe('Todo\nbien');
  });

  it('CAL-A8: hasta 500 caracteres', () => {
    expect(ratingInput.safeParse({ score: 5, comment: '🏹'.repeat(500) }).success).toBe(true);
    expect(ratingInput.safeParse({ score: 5, comment: 'x'.repeat(501) }).success).toBe(false);
  });

  it.each([0, 6, 4.5, '5', null, undefined])('CAL-A6, CAL-A7: %j no es un puntaje', (score) => {
    expect(ratingInput.safeParse({ score }).success).toBe(false);
  });

  it('no se puede elegir a quién se califica', () => {
    expect(ratingInput.safeParse({ score: 5, sellerId: 'x' }).success).toBe(false);
  });
});
