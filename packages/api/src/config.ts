import { LOG_LEVELS, type LogLevel } from './infra/logger.ts';

export interface Config {
  /** Origen público, sin barra final. Se compara contra `Origin`. */
  appUrl: string;
  port: number;
  logLevel: LogLevel;
}

/** Solo un origen, y con HTTPS salvo en la propia máquina. */
function origin(value: string): string | undefined {
  const url = URL.parse(value);
  if (!url || `${url.origin}/` !== url.href) return undefined;
  const isSafe = url.protocol === 'https:' || url.hostname === 'localhost';
  return isSafe ? url.origin : undefined;
}

function port(value: string): number | undefined {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 && number < 65_536 ? number : undefined;
}

/**
 * Lee las variables de entorno y se niega a arrancar si falta una o está mal.
 * Cada tarea suma las suyas cuando las usa; la lista completa está en `.env.example`.
 */
export function readConfig(env: Record<string, string | undefined>): Config {
  const invalid: string[] = [];
  const read = <T>(name: string, parse: (value: string) => T | undefined, byDefault = ''): T => {
    const value = parse(env[name] || byDefault);
    if (value === undefined) invalid.push(name);
    return value as T;
  };

  const config = {
    appUrl: read('APP_URL', origin),
    port: read('PORT', port, '3000'),
    logLevel: read('LOG_LEVEL', (value) => LOG_LEVELS.find((level) => level === value), 'info'),
  };
  if (invalid.length > 0) {
    throw new Error(
      `Faltan variables o están mal: ${invalid.join(', ')}. Ver docs/OPERACIONES.md §2.`,
    );
  }
  return config;
}
