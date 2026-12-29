/**
 * Todos los topes del producto. Los números salen de las specs; el ID dice de cuál.
 * Los límites de uso por IP o correo son de la API y se suman en BE-1.
 */
export const LIMITS = {
  /** Cuerpo JSON de un pedido. La publicación más larga posible no llega a 20 kB. */
  request: { maxJsonBytes: 64 * 1024 },

  /** CTA-A1 */
  displayName: { min: 2, max: 40 },
  /** El máximo de una dirección de correo (RFC 5321). */
  email: { max: 254 },
  /** CTA-A2. El máximo es en bytes: bcrypt ignora lo que sigue. */
  password: { minLength: 8, maxBytes: 72 },
  /** CTA-A3, CTA-A7 */
  code: { digits: 6, resendAfterSeconds: 60 },
  /** CTA-A11 */
  session: { idleDays: 30, maxDays: 90 },

  /** PUB-A2, PUB-A5 y casos borde de la spec 002 */
  photos: {
    min: 1,
    max: 4,
    maxBytes: 10 * 1024 * 1024,
    maxPixels: 50_000_000,
    unpublishedHours: 24,
  },
  /** El identificador público de una publicación, en `/p/:shortId`. */
  shortId: { length: 10 },
  /** PUB-A6 */
  title: { min: 5, max: 60 },
  /** PUB-A7 */
  description: { min: 10, max: 2000 },
  /** PUB-A8 */
  price: { min: 1, max: 999_999_999 },
  /** PUB-A9 */
  city: { min: 2, max: 60 },
  /** PUB-A14 */
  brand: { max: 40 },
  model: { max: 60 },
  year: { min: 1950 },
  /** PUB-A15 */
  extras: { max: 6, nameMax: 30, valueMax: 60 },
  /** PUB-A21 */
  listings: { active: 50, perDay: 10 },

  /** EXP-A2 y casos borde de la spec 003 */
  search: {
    pageSize: 20,
    queryMax: 80,
    /**
     * EXP-A5. Desde qué parecido se perdona un error de tipeo: 1 es idéntica, 0 es cualquiera.
     * Bajo trae ruido; alto no perdona nada. La tabla para decidir está en
     * `packages/api/src/repositories/typos.test.ts`.
     */
    typoSimilarity: 0.4,
  },

  /** CAL-A2, CAL-A8, PER-A5 */
  rating: { linkDays: 90, commentMax: 500, pageSize: 10 },
} as const;
