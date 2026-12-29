import { globSync, readFileSync } from 'node:fs';
import { isBuiltin } from 'node:module';
import { posix } from 'node:path';

/**
 * Verifica que cada import respete las capas de docs/ARQUITECTURA.md §4.
 * Lo que no está permitido acá se rechaza, incluida una carpeta nueva de la API.
 */

export interface SourceFile {
  path: string;
  source: string;
}

export interface Violation {
  path: string;
  line: number;
  imported: string;
  reason: string;
}

/** Cada unidad y las otras que puede importar. `api` es la raíz de `packages/api/src`. */
const ALLOWED = {
  shared: [],
  web: ['shared'],
  api: ['shared', 'routes', 'pages', 'middleware', 'services', 'repositories', 'infra', 'jobs'],
  routes: ['shared', 'middleware', 'services'],
  pages: ['shared', 'middleware', 'services'],
  middleware: ['shared', 'services', 'infra'],
  jobs: ['shared', 'services'],
  services: ['shared', 'repositories', 'infra'],
  repositories: ['shared'],
  infra: ['shared'],
} as const satisfies Record<string, readonly string[]>;

type Unit = keyof typeof ALLOWED;

/** Librerías que solo puede tocar una parte del sistema. */
const RESERVED: { matches: RegExp; units: readonly Unit[] }[] = [
  { matches: /^pg(\/|$)/, units: ['repositories'] },
  { matches: /^@supabase\//, units: ['infra'] },
  { matches: /^sharp(\/|$)/, units: ['infra'] },
  { matches: /^(@hono\/|hono(\/|$))/, units: ['api', 'routes', 'pages', 'middleware'] },
];

const SHARED_LIBRARIES = ['zod'];

const isUnit = (name: string): name is Unit => Object.hasOwn(ALLOWED, name);

/** `packages/api/src/routes/x.ts` → `routes`. Devuelve la carpeta aunque no tenga regla. */
function unitOf(path: string): string {
  const [, name, rest] = path.match(/^packages\/([^/]+)\/src\/(.+)$/) ?? [];
  if (!name || !rest) return path;
  if (name !== 'api') return name;
  const [folder] = rest.split('/');
  return rest.includes('/') && folder ? folder : 'api';
}

export const isTest = (path: string) => /\.test\.\w+$/.test(path) || path.includes('/src/test/');

/** Borra los comentarios sin mover los números de línea. */
export const withoutComments = (source: string) =>
  source.replace(/^[ \t]*(?:\/\/.*|\/?\*(?:(?!\*\/).)*(?:\*\/)?)/gm, '');

const IMPORTS = [
  /\b(?:import|export)\b[^'"`;()]*?\bfrom\s*(['"])(?<name>[^'"]+)\1/dg,
  /\bimport\s*(['"])(?<name>[^'"]+)\1/dg,
  /\b(?:import|require)\s*\(\s*(?:(['"`])(?<name>[^'"`$]+)\1\s*[,)])?/dg,
];

function importsOf(source: string): { name: string; line: number }[] {
  const code = withoutComments(source);
  return IMPORTS.flatMap((pattern) =>
    [...code.matchAll(pattern)].map((match) => {
      const [start] = match.indices?.groups?.name ?? [match.index];
      return { name: match.groups?.name ?? '', line: code.slice(0, start).split('\n').length };
    }),
  ).sort((a, b) => a.line - b.line);
}

function reasonAgainst(path: string, unit: Unit, imported: string): string | null {
  if (!imported) return 'el nombre del import dinámico tiene que ser un texto fijo';

  const target = imported.startsWith('.')
    ? unitOf(posix.join(posix.dirname(path), imported))
    : imported.match(/^@bas\/([^/]+)/)?.[1];

  if (target) {
    const allowed: readonly string[] = ALLOWED[unit];
    return target === unit || allowed.includes(target) ? null : `${unit} no puede usar ${target}`;
  }

  if (unit === 'shared') {
    return SHARED_LIBRARIES.includes(imported) ? null : 'shared es puro: solo admite zod';
  }
  if (isBuiltin(imported)) {
    return unit === 'web' ? 'el navegador no tiene los módulos de Node' : null;
  }
  const reserved = RESERVED.find(({ matches }) => matches.test(imported));
  if (reserved && !reserved.units.includes(unit)) {
    return `${imported} solo se usa en ${reserved.units.join(', ')}`;
  }
  return null;
}

export function checkLayers(files: SourceFile[]): Violation[] {
  return files
    .filter(({ path }) => !isTest(path))
    .flatMap(({ path, source }) => {
      const unit = unitOf(path);
      if (!isUnit(unit)) {
        const reason = `la carpeta ${unit} no tiene regla en scripts/layers.ts`;
        return [{ path, line: 1, imported: '', reason }];
      }
      return importsOf(source).flatMap(({ name, line }) => {
        const reason = reasonAgainst(path, unit, name);
        return reason ? [{ path, line, imported: name, reason }] : [];
      });
    });
}

if (import.meta.main) {
  const files = globSync('packages/*/src/**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}').map((file) => ({
    path: file.replaceAll('\\', '/'),
    source: readFileSync(file, 'utf8'),
  }));
  const violations = checkLayers(files);
  for (const { path, line, imported, reason } of violations) {
    console.error(`${path}:${line}  ${imported}  ${reason}`);
  }
  if (files.length === 0) console.error('capas: no se encontraron archivos para revisar');
  if (violations.length > 0 || files.length === 0) process.exit(1);
  console.log(`capas: ${files.length} archivos sin problemas`);
}
