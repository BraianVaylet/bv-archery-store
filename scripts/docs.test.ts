import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SECURITY_HEADERS } from '../packages/api/src/middleware/headers.ts';
import {
  CATEGORIES,
  CONDITIONS,
  DISCIPLINES,
  ERRORS,
  FIELD_CODES,
  HANDS,
  SCORES,
} from '../packages/shared/src/index.ts';

/** Los documentos mandan: si cambia una tabla, el código tiene que cambiar con ella. */

const section = (file: string, title: string) => {
  const text = readFileSync(file, 'utf8');
  const start = text.indexOf(`\n## ${title}`);
  if (start < 0) throw new Error(`${file} no tiene la sección «${title}»`);
  const end = text.indexOf('\n## ', start + 1);
  return text.slice(start, end < 0 ? undefined : end);
};

const rows = (text: string) =>
  text
    .split('\n')
    .filter((line) => line.startsWith('| '))
    .map((line) =>
      line
        .split('|')
        .slice(1, -1)
        .map((cell) => cell.trim()),
    );

describe('docs/FUNCIONAL.md §5', () => {
  const listed = (name: string) => {
    const row = rows(section('docs/FUNCIONAL.md', '5.')).find(([field]) =>
      field?.startsWith(`**${name}**`),
    );
    return row?.[1]?.split(' · ');
  };

  it.each([
    ['Categoría', CATEGORIES],
    ['Disciplina', DISCIPLINES],
    ['Estado', CONDITIONS],
    ['Mano', HANDS],
  ])('PUB-A13: %s tiene los mismos valores, en el mismo orden', (name, catalog) => {
    expect(Object.values(catalog)).toEqual(listed(name));
  });
});

describe('docs/API.md §1', () => {
  it('los códigos de campo son los documentados', () => {
    const documented = rows(section('docs/API.md', '1.'))
      .map(([code = '']) => code.match(/^`([A-Z_]+)`$/)?.[1])
      .filter((code) => code !== undefined);
    expect(documented).toEqual([...FIELD_CODES]);
  });
});

describe('docs/API.md §6', () => {
  it('FUN-A11: cada error tiene el mismo código, estado y texto', () => {
    const documented = rows(section('docs/API.md', '6.'))
      .filter(([code]) => code?.startsWith('`'))
      .map(([code = '', status, text = '']) => [
        code.replaceAll('`', ''),
        { status: Number(status), message: text.match(/«(.+?)»/)?.[1] ?? null },
      ]);
    expect(documented.length).toBeGreaterThan(10);
    expect(ERRORS).toEqual(Object.fromEntries(documented));
  });
});

describe('specs/006-calificaciones', () => {
  it('CAL-A6: los puntajes tienen los nombres de la spec', () => {
    const spec = readFileSync('specs/006-calificaciones/spec.md', 'utf8');
    expect(spec).toContain(`botones del 1 al 5: ${Object.values(SCORES).join(', ')}.`);
  });
});

describe('docs/SEGURIDAD.md §7', () => {
  it('las cabeceras son las documentadas', () => {
    const [, block = ''] = section('docs/SEGURIDAD.md', '7.').split('```');
    const documented = block
      .replace(/\n {2}/g, ' ')
      .trim()
      .split('\n')
      .map((line) => {
        const [name = '', ...value] = line.split(': ');
        return [name, value.join(': ')];
      });
    expect(SECURITY_HEADERS).toEqual(Object.fromEntries(documented));
  });
});
