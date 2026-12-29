import { X509Certificate } from 'node:crypto';
import { LOG_LEVELS, type LogLevel } from './infra/logger.ts';

export interface Config {
  /** Origen público, sin barra final. Se compara contra `Origin`. */
  appUrl: string;
  port: number;
  logLevel: LogLevel;
  databaseUrl: string;
  /** Contra qué se verifica la base. Nulo solo en la propia máquina. */
  databaseCaCert: string | null;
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
 * Solo con el rol `app_api`: con el dueño de las tablas todo andaría igual y RLS no frenaría nada.
 * Sin parámetros, porque `pg` les da prioridad y `sslmode` puede apagar la verificación.
 */
function databaseUrl(value: string): string | undefined {
  const url = URL.parse(value);
  if (!url || !/^postgres(ql)?:$/.test(url.protocol) || url.search || url.hash) return undefined;
  // El pooler de Supabase le agrega el proyecto al rol.
  return /^app_api(\.[a-z0-9]+)?$/.test(url.username) ? value : undefined;
}

function certificate(value: string): string | undefined {
  try {
    new X509Certificate(value);
    return value;
  } catch {
    return undefined;
  }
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

  const url = read('DATABASE_URL', databaseUrl);
  const isLocal = url !== undefined && new URL(url).hostname === 'localhost';
  const config = {
    appUrl: read('APP_URL', origin),
    port: read('PORT', port, '3000'),
    logLevel: read('LOG_LEVEL', (value) => LOG_LEVELS.find((level) => level === value), 'info'),
    databaseUrl: url,
    databaseCaCert: read('DATABASE_CA_CERT', (value) => (isLocal ? null : certificate(value))),
  };
  if (invalid.length > 0) {
    throw new Error(
      `Faltan variables o están mal: ${invalid.join(', ')}. Ver docs/OPERACIONES.md §2.`,
    );
  }
  return config;
}
