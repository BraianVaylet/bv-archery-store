import { LIMITS } from './limits.ts';

interface ErrorEntry {
  status: number;
  /** `null`: el texto depende de la pantalla y lo define su spec. */
  message: string | null;
}

const UNEXPECTED = 'Algo salió mal. Probá de nuevo.';

/**
 * Catálogo de docs/API.md §6. La API responde el código; el texto lo pone la interfaz.
 */
export const ERRORS = {
  VALIDATION: { status: 400, message: null },
  UNAUTHENTICATED: { status: 401, message: 'Ingresá para seguir.' },
  BAD_CREDENTIALS: { status: 401, message: 'Correo o contraseña incorrectos.' },
  BAD_ORIGIN: { status: 403, message: UNEXPECTED },
  EMAIL_NOT_VERIFIED: { status: 403, message: null },
  OWN_RATING_LINK: { status: 403, message: 'Este link es para quien te compró.' },
  NOT_FOUND: { status: 404, message: null },
  ALREADY_RATED: { status: 409, message: 'Esta venta ya tiene su calificación.' },
  INVALID_TRANSITION: { status: 409, message: 'La publicación cambió. Actualizá la página.' },
  LINK_EXPIRED: { status: 410, message: 'Este link venció.' },
  PHOTO_TOO_LARGE: {
    status: 413,
    message: `La foto pesa más de ${LIMITS.photos.maxBytes / 1024 / 1024} MB.`,
  },
  PHOTO_UNSUPPORTED: { status: 415, message: 'Usá una foto JPG, PNG o WebP.' },
  CODE_INVALID: { status: 422, message: 'El código no es correcto o venció.' },
  PASSWORD_LEAKED: {
    status: 422,
    message: 'Esa contraseña apareció en filtraciones. Elegí otra.',
  },
  RATE_LIMITED: { status: 429, message: null },
  DAILY_LIMIT: { status: 429, message: 'Llegaste al límite de publicaciones por hoy.' },
  ACTIVE_LIMIT: {
    status: 409,
    message: `Tenés ${LIMITS.listings.active} publicaciones activas. Marcá vendida o borrá alguna.`,
  },
  INTERNAL: { status: 500, message: UNEXPECTED },
  UNAVAILABLE: { status: 503, message: 'El servicio no responde. Probá en unos minutos.' },
} as const satisfies Record<string, ErrorEntry>;

export type ErrorCode = keyof typeof ERRORS;

/** Qué tiene de malo un campo. El texto lo pone cada pantalla. */
export const FIELD_CODES = [
  'REQUIRED',
  'TOO_SHORT',
  'TOO_LONG',
  'TOO_MANY',
  'HAS_LINK',
  'INVALID',
  'UNKNOWN',
] as const;
export type FieldCode = (typeof FIELD_CODES)[number];

/** Un error previsto. El servicio lo levanta y la API lo traduce a su estado y su código. */
export class AppError extends Error {
  readonly code: ErrorCode;
  /** Solo en `VALIDATION`. */
  readonly fields: Record<string, FieldCode> | undefined;

  constructor(code: ErrorCode, fields?: Record<string, FieldCode>) {
    super(code);
    this.name = 'AppError';
    this.code = code;
    this.fields = fields;
  }
}
