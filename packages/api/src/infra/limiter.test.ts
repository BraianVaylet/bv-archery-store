import { AppError } from '@bas/shared';
import { beforeEach, describe, expect, it } from 'vitest';
import { createLimiter, RateLimited } from './limiter.ts';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

let time: number;
beforeEach(() => {
  time = 1_000_000;
});
const now = () => time;
const limiter = (...allowances: { max: number; seconds: number }[]) =>
  createLimiter(allowances, { now });

/** Los segundos que manda esperar; 0 si dejó pasar. */
function wait(run: () => unknown): number {
  try {
    run();
    return 0;
  } catch (error) {
    if (error instanceof RateLimited) return error.retryAfterSeconds;
    throw error;
  }
}

describe('createLimiter', () => {
  it('deja pasar los permitidos y frena el siguiente, con cuánto falta', () => {
    const contact = limiter({ max: 20, seconds: 3600 });
    for (let use = 0; use < 20; use++) contact.use('a');
    time += 10 * MINUTE;
    expect(wait(() => contact.use('a'))).toBe(50 * 60);
  });

  it('el error es de negocio', () => {
    const code = limiter({ max: 1, seconds: 60 });
    code.use('a');
    expect(() => code.use('a')).toThrow(AppError);
    expect(() => code.use('a')).toThrow('RATE_LIMITED');
  });

  it('cada clave tiene su cuenta', () => {
    const code = limiter({ max: 1, seconds: 60 });
    code.use('a');
    expect(wait(() => code.use('b'))).toBe(0);
  });

  it('la ventana corre: en ningún tramo entran más de los permitidos', () => {
    const search = limiter({ max: 3, seconds: 60 });
    // Con una ventana fija, dos tandas pegadas al borde pasarían las dos.
    time += 59_000;
    for (let use = 0; use < 3; use++) search.use('a');
    time += 2000;
    expect(wait(() => search.use('a'))).toBe(58);
    time += 58_000;
    expect(wait(() => search.use('a'))).toBe(0);
  });

  it('los lugares se liberan de a uno, a medida que vence cada uso', () => {
    const search = limiter({ max: 2, seconds: 60 });
    search.use('a');
    time += 30_000;
    search.use('a');
    time += 30_000;
    expect(wait(() => search.use('a'))).toBe(0);
    expect(wait(() => search.use('a'))).toBe(30);
  });

  it('con dos topes manda el que más hace esperar', () => {
    const code = limiter({ max: 1, seconds: 60 }, { max: 2, seconds: 24 * 3600 });
    code.use('a');
    expect(wait(() => code.use('a'))).toBe(60);
    time += MINUTE;
    code.use('a');
    time += MINUTE;
    expect(wait(() => code.use('a'))).toBe(24 * 3600 - 120);
  });

  it('insistir estando frenado no alarga la espera', () => {
    const code = limiter({ max: 1, seconds: 60 });
    code.use('a');
    for (let second = 0; second < 59; second++) {
      time += 1000;
      expect(wait(() => code.use('a'))).toBe(59 - second);
    }
    time += 1000;
    expect(wait(() => code.use('a'))).toBe(0);
  });

  it('nunca manda esperar 0 segundos', () => {
    const code = limiter({ max: 1, seconds: 60 });
    code.use('a');
    time += MINUTE - 1;
    expect(wait(() => code.use('a'))).toBe(1);
  });

  describe('un uso se puede deshacer', () => {
    it('CTA-A10: ingresar bien no gasta un intento', () => {
      const signIn = limiter({ max: 2, seconds: 900 });
      for (let time = 0; time < 5; time++) signIn.use('a')();
      signIn.use('a');
      signIn.use('a');
      expect(wait(() => signIn.use('a'))).toBe(900);
    });

    it('CTA-A10: cien intentos a la vez no pasan antes de saber si fallaron', () => {
      const signIn = limiter({ max: 5, seconds: 900 });
      const waits = Array.from({ length: 100 }, () => wait(() => signIn.use('a')));
      expect(waits.filter((seconds) => seconds === 0)).toHaveLength(5);
    });

    it('deshace solo el suyo, una sola vez, aunque ya haya vencido', () => {
      const signIn = limiter({ max: 2, seconds: 60 });
      const undo = signIn.use('a');
      signIn.use('a');
      undo();
      undo();
      signIn.use('a');
      expect(wait(() => signIn.use('a'))).toBe(60);

      const late = signIn.use('b');
      time += HOUR;
      signIn.use('b');
      signIn.use('b');
      late();
      expect(wait(() => signIn.use('b'))).toBe(60);
    });
  });

  describe('la memoria tiene un tope', () => {
    const small = () => createLimiter([{ max: 1, seconds: 60 }], { now, maxKeys: 3 });

    it('al llenarse olvida la clave que hace más que no se usa', () => {
      const code = small();
      for (const key of ['a', 'b', 'c', 'd']) code.use(key);
      expect(code.size).toBe(3);
      expect(wait(() => code.use('d'))).toBe(60);
      expect(wait(() => code.use('b'))).toBe(60);
      expect(wait(() => code.use('a'))).toBe(0);
    });

    it('usar una clave la vuelve reciente', () => {
      const code = createLimiter([{ max: 2, seconds: 60 }], { now, maxKeys: 3 });
      for (const key of ['a', 'b', 'c', 'a', 'd']) code.use(key);
      expect(wait(() => code.use('a'))).toBe(60);
    });

    it('por muchas claves inventadas que lleguen, no la pasan', () => {
      const code = createLimiter([{ max: 1, seconds: 60 }], { now });
      for (let key = 0; key < 30_000; key++) code.use(String(key));
      expect(code.size).toBe(10_000);
    });

    it('una clave sin usos no ocupa lugar', () => {
      const code = small();
      code.use('a')();
      expect(code.size).toBe(0);
    });
  });
});
