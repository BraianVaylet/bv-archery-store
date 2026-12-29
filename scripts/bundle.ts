import { globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

/** Presupuesto de docs/ARQUITECTURA.md §11, en kB comprimidos. */
const MAX_INITIAL_KB = 130;

/** Rastros de Supabase en el código. El nombre suelto se admite: lo cita la política de privacidad. */
const FORBIDDEN = /supabase-js|\.supabase\.co|sb_(?:secret|publishable)_/i;

/** La CSP solo admite archivos del mismo origen: un `data:` se ve en desarrollo y falla publicado. */
const INLINED = /url\(\s*["']?data:/i;

const PRELOADED = /<link\b[^>]*\brel="preload"[^>]*\bhref="\/([^"]+)"/g;

/** La entrada y los `modulepreload`: Vite precarga todo lo que la entrada importa de forma estática. */
const INITIAL_SCRIPTS = /<(?:script|link)\b[^>]*\b(?:src|href)="\/([^"]+\.js)"/g;

export function checkBundle(
  dist: string,
  maxInitialKb: number,
): { initialKb: number; problems: string[] } {
  const problems: string[] = [];

  const html = readFileSync(join(dist, 'index.html'), 'utf8');
  const initial = [...html.matchAll(INITIAL_SCRIPTS)].map(([, file = '']) => file);
  const bytes = initial.reduce(
    (total, file) => total + gzipSync(readFileSync(join(dist, file))).length,
    0,
  );
  const initialKb = Math.round(bytes / 100) / 10;

  if (initial.length === 0) problems.push('index.html no carga ningún script');
  if (initialKb > maxInitialKb) {
    problems.push(`JavaScript inicial: ${initialKb} kB, presupuesto ${maxInitialKb} kB`);
  }

  for (const file of globSync('**/*.{js,html,css,map}', { cwd: dist })) {
    const [match] = readFileSync(join(dist, file), 'utf8').match(FORBIDDEN) ?? [];
    if (match) problems.push(`${file} contiene «${match}»: el navegador no conoce Supabase`);
  }

  const styles = globSync('**/*.css', { cwd: dist }).map((file) => ({
    file,
    css: readFileSync(join(dist, file), 'utf8'),
  }));
  for (const { file, css } of styles) {
    if (INLINED.test(css)) problems.push(`${file} incrusta un \`data:\`: la CSP lo bloquea`);
  }
  for (const [, file = ''] of html.matchAll(PRELOADED)) {
    if (!styles.some(({ css }) => css.includes(`/${file}`))) {
      problems.push(`se precarga ${file} y ningún estilo lo usa`);
    }
  }

  return { initialKb, problems };
}

if (import.meta.main) {
  const { initialKb, problems } = checkBundle('packages/web/dist', MAX_INITIAL_KB);
  for (const problem of problems) console.error(`bundle: ${problem}`);
  if (problems.length > 0) process.exit(1);
  console.log(`bundle: ${initialKb} kB de JavaScript inicial, presupuesto ${MAX_INITIAL_KB} kB`);
}
