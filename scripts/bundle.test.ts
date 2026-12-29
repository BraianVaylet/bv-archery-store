import { randomBytes } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { checkBundle } from './bundle.ts';

/** Texto que gzip casi no puede achicar: pesa lo mismo antes y después. */
const incompressible = (kilobytes: number) =>
  `/*${randomBytes((kilobytes * 1000 * 3) / 4).toString('base64')}*/`;

let dist: string;

function build(files: Record<string, string>, head: string) {
  mkdirSync(join(dist, 'assets'), { recursive: true });
  writeFileSync(join(dist, 'index.html'), `<!doctype html><head>${head}</head>`);
  for (const [name, content] of Object.entries(files)) {
    writeFileSync(join(dist, 'assets', name), content);
  }
}

const entry = (name: string) => `<script type="module" crossorigin src="/assets/${name}"></script>`;
const preload = (name: string) => `<link rel="modulepreload" crossorigin href="/assets/${name}">`;

beforeEach(() => {
  dist = mkdtempSync(join(tmpdir(), 'bundle-'));
});
afterEach(() => {
  rmSync(dist, { recursive: true, force: true });
});

describe('tamaño inicial', () => {
  it('suma la entrada y lo que se precarga', () => {
    build(
      { 'index.js': incompressible(20), 'vendor.js': incompressible(30) },
      entry('index.js') + preload('vendor.js'),
    );
    const { initialKb, problems } = checkBundle(dist, 100);
    expect(initialKb).toBeGreaterThan(35);
    expect(initialKb).toBeLessThan(55);
    expect(problems).toEqual([]);
  });

  it('falla si se pasa del presupuesto', () => {
    build({ 'index.js': incompressible(60) }, entry('index.js'));
    expect(checkBundle(dist, 30).problems).toHaveLength(1);
  });

  it('no cuenta lo que se carga aparte', () => {
    build({ 'index.js': 'a()', 'Vender.js': incompressible(60) }, entry('index.js'));
    expect(checkBundle(dist, 30).problems).toEqual([]);
  });

  it('falla si no encuentra ningún script: un build vacío no es un build chico', () => {
    build({}, '');
    expect(checkBundle(dist, 30).problems).toHaveLength(1);
  });
});

describe('lo que nunca puede llegar al navegador', () => {
  it.each([
    ['la librería', 'const h={"X-Client-Info":"supabase-js/2.120.1"}'],
    ['la dirección del proyecto', 'fetch("https://abc.supabase.co/rest/v1")'],
    ['una clave secreta', 'const k="sb_secret_abc"'],
    ['una clave publicable', 'const k="sb_publishable_abc"'],
  ])('%s, aunque esté en un archivo que se carga aparte', (_name, code) => {
    build({ 'index.js': 'a()', 'Cuenta.js': code }, entry('index.js'));
    const { problems } = checkBundle(dist, 30);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('Cuenta.js');
  });

  it('nombrar a Supabase en la política de privacidad está bien', () => {
    build({ 'index.js': 'const t="Usamos Supabase para guardar los datos."' }, entry('index.js'));
    expect(checkBundle(dist, 30).problems).toEqual([]);
  });
});
