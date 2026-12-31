import { type Allowance, AppError } from '@bas/shared';

/** Entran de sobra las redes de un día. Con 120 usos cada una son 17 MB. */
const MAX_KEYS = 10_000;

export class RateLimited extends AppError {
  readonly retryAfterSeconds: number;

  constructor(retryAfterSeconds: number) {
    super('RATE_LIMITED');
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export interface Limiter {
  /**
   * Anota un uso de `key`. Si no le quedan, levanta `RateLimited` y no lo anota.
   *
   * Devuelve cómo deshacerlo, para lo que solo cuenta si falla: se anota antes y se deshace si
   * salió bien. Anotar después dejaría pasar cien intentos a la vez.
   */
  use(key: string): () => void;
  /** Claves en memoria. */
  readonly size: number;
}

interface Options {
  /** Milisegundos. El reloj del proceso, que no salta si se corrige la hora. */
  now?: () => number;
  maxKeys?: number;
}

/** Cuenta en memoria: sirve con un solo proceso, y reiniciar la vacía (docs/SEGURIDAD.md §8). */
export function createLimiter(
  allowances: readonly Allowance[],
  { now = () => performance.now(), maxKeys = MAX_KEYS }: Options = {},
): Limiter {
  const longest = Math.max(...allowances.map(({ seconds }) => seconds * 1000));
  /** Cuándo fue cada uso. Las claves van de la que hace más que no se usa a la más reciente. */
  const uses = new Map<string, number[]>();

  return {
    use(key) {
      const time = now();
      const recent = (uses.get(key) ?? []).filter((use) => use > time - longest);
      const waits = allowances.map(({ max, seconds }) => {
        const oldest = recent.at(-max);
        return oldest === undefined ? 0 : oldest + seconds * 1000 - time;
      });
      const wait = Math.max(...waits);
      if (wait > 0) throw new RateLimited(Math.ceil(wait / 1000));

      uses.delete(key);
      uses.set(key, [...recent, time]);
      const [forgotten] = uses.keys();
      if (uses.size > maxKeys && forgotten !== undefined) uses.delete(forgotten);

      let isUndone = false;
      return () => {
        const current = uses.get(key);
        const index = current?.indexOf(time) ?? -1;
        if (isUndone || !current || index < 0) return;
        isUndone = true;
        current.splice(index, 1);
        if (current.length === 0) uses.delete(key);
      };
    },
    get size() {
      return uses.size;
    },
  };
}
