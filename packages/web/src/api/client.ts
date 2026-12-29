import { ERRORS, type ErrorCode, type FieldCode } from '@bas/shared';

export const OFFLINE_MESSAGE = 'Sin conexión. Revisá tu señal y probá de nuevo.';

interface ErrorBody {
  code: ErrorCode;
  fields?: Record<string, FieldCode>;
  requestId?: string;
}

/** Un pedido que no salió bien. `OFFLINE` no viene de la API: el pedido no llegó o no volvió. */
export class ApiError extends Error {
  readonly code: ErrorCode | 'OFFLINE';
  /** Solo en `VALIDATION`. */
  readonly fields: Record<string, FieldCode>;
  /** Para buscarlo en los logs. */
  readonly reference: string | undefined;

  constructor(code: ErrorCode | 'OFFLINE', details: Partial<ErrorBody> = {}) {
    super(code);
    this.name = 'ApiError';
    this.code = code;
    this.fields = details.fields ?? {};
    this.reference = details.requestId;
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
}

/** El único lugar que llama a la API. `T` es el tipo del esquema de la respuesta. */
export async function request<T>(
  path: string,
  { method = 'GET', body, signal }: RequestOptions = {},
): Promise<T> {
  let response: Response;
  let text: string;
  try {
    response = await fetch(path, {
      method,
      ...(signal && { signal }),
      ...(body !== undefined && {
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }),
    });
    text = await response.text();
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError('OFFLINE');
  }
  if (!response.ok) throw toApiError(text);
  return (text ? JSON.parse(text) : undefined) as T;
}

/** Un proxy puede contestar cualquier cosa: lo que no tiene la forma de la API es inesperado. */
function toApiError(text: string): ApiError {
  try {
    const { error } = JSON.parse(text) as { error: ErrorBody };
    if (Object.hasOwn(ERRORS, error.code)) return new ApiError(error.code, error);
  } catch {}
  return new ApiError('INTERNAL');
}

/** Lo que se le dice a la persona. Nunca un mensaje técnico. */
export function describeError(error: unknown): { message: string; reference?: string } {
  if (!(error instanceof ApiError)) {
    return { message: navigator.onLine ? ERRORS.INTERNAL.message : OFFLINE_MESSAGE };
  }
  if (error.code === 'OFFLINE') return { message: OFFLINE_MESSAGE };
  return {
    message: ERRORS[error.code].message ?? ERRORS.INTERNAL.message,
    ...(error.reference && { reference: error.reference }),
  };
}
