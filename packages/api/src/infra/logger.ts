import { type Logger, pino } from 'pino';

export type { Logger };

export const LOG_LEVELS = ['debug', 'info', 'warn', 'error', 'silent'] as const;
export type LogLevel = (typeof LOG_LEVELS)[number];

const SENSITIVE: [RegExp, string][] = [
  [/\b(\w+:\/\/[^\s:/]+):\S+@/g, '$1:[clave]@'],
  [/[\w.+%-]+@[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}/gi, '[correo]'],
  [/\+?549\d{10}/g, '[celular]'],
  [/\bsb_secret_[\w-]+/g, '[clave]'],
  [/\beyJ[\w-]+\.[\w-]+\.[\w-]+/g, '[token]'],
  // 32 bytes en base64url: el valor de una sesión y la firma de un link de calificación.
  [/[\w-]{43,}/g, '[token]'],
];

const scrub = (text: string) =>
  SENSITIVE.reduce((result, [pattern, label]) => result.replace(pattern, label), text);

/** Sin `detail` ni `where`: Postgres pone ahí los valores de la fila. */
const describeError = (error: unknown): unknown =>
  error instanceof Error
    ? {
        type: error.name,
        message: error.message,
        code: 'code' in error ? error.code : undefined,
        stack: error.stack,
        cause: error.cause && describeError(error.cause),
      }
    : error;

/**
 * Tacha sobre la línea terminada, no campo por campo: así no importa si el dato vino en un
 * mensaje de error, en un objeto anidado o en un campo que nadie previó.
 */
export const createLogger = (
  level: LogLevel,
  write: (line: string) => void = (line) => process.stdout.write(line),
): Logger =>
  pino(
    { level, base: null, serializers: { err: describeError } },
    {
      write: (line: string) => {
        const entry = JSON.parse(line, (_, value) =>
          typeof value === 'string' ? scrub(value) : value,
        );
        write(`${JSON.stringify(entry)}\n`);
      },
    },
  );
