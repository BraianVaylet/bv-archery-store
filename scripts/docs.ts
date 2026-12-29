import { readFileSync } from 'node:fs';

/** Lectura de los documentos para los tests que los comparan con el código. */

/** El texto de una sección, desde `## <título>` hasta la siguiente. */
export function section(file: string, title: string): string {
  const text = readFileSync(file, 'utf8');
  const start = text.indexOf(`\n## ${title}`);
  if (start < 0) throw new Error(`${file} no tiene la sección «${title}»`);
  const end = text.indexOf('\n## ', start + 1);
  return text.slice(start, end < 0 ? undefined : end);
}

/** Las filas de las tablas, encabezado incluido, sin la línea de guiones. */
export const rows = (text: string): string[][] =>
  text
    .split('\n')
    .filter((line) => line.startsWith('| '))
    .map((line) =>
      line
        .split('|')
        .slice(1, -1)
        .map((cell) => cell.trim()),
    );
