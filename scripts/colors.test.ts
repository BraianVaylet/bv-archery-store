import { describe, expect, it } from 'vitest';
import { checkColors } from './colors.ts';

const path = 'packages/web/src/components/Button.tsx';
const found = (source: string, file = path) =>
  checkColors([{ path: file, source }]).map(({ literal }) => literal);

describe('colores: lo prohibido', () => {
  it.each([
    ['hexadecimal en una clase', '<a className="bg-[#1FC3E8]" />', '#1FC3E8'],
    ['hexadecimal corto', "const style = { color: '#fff' };", '#fff'],
    ['hexadecimal con transparencia', '.a { color: #0f1d2480; }', '#0f1d2480'],
    ['función', '.a { color: rgb(15 29 36); }', 'rgb('],
    ['función moderna', '.a { background: oklch(0.7 0.1 220); }', 'oklch('],
    ['función en una clase', '<a className="text-[hsl(190,80%,50%)]" />', 'hsl('],
    ['espacio de color', '.a { color: color(display-p3 1 0 0); }', 'color('],
    ['nombre en CSS', '.a { color: white; }', 'white'],
    ['nombre en una propiedad compuesta', '.a { border: 1px solid red; }', 'red'],
    ['nombre en una variable', '.a { --card-color: tomato; }', 'tomato'],
    ['nombre en un atributo', '<circle fill="white" />', 'white'],
    ['nombre en un atributo con llaves', "<circle stroke={'black'} />", 'black'],
    ['nombre en un estilo', "const s = { backgroundColor: 'white' };", 'white'],
    ['nombre en una clase', '<a className="flex text-white" />', 'text-white'],
    ['nombre entre corchetes', '<a className="bg-[white]" />', 'bg-[white]'],
    ['con variante', '<a className="hover:bg-black/50" />', 'bg-black'],
    ['paleta de Tailwind', '<a className="border-slate-200" />', 'border-slate-200'],
    ['paleta con lado', '<a className="border-t-red-500" />', 'border-t-red-500'],
  ])('%s', (_name, source, literal) => {
    expect(found(source)).toEqual([literal]);
  });

  it('dice el archivo y la línea', () => {
    expect(checkColors([{ path, source: '\n\n<a className="text-white" />' }])).toEqual([
      { path, line: 3, literal: 'text-white' },
    ]);
  });
});

describe('colores: lo permitido', () => {
  it.each([
    ['tokens en clases', '<a className="bg-accent text-on-accent border-border-control" />'],
    ['medidas de Tailwind', '<a className="max-w-100 gap-x-150 duration-200" />'],
    ['tokens en CSS', '.a { outline: 3px solid var(--color-link); }'],
    ['anillos', '<circle fill="var(--score-5)" stroke="none" />'],
    ['palabras sin color', '.a { color: inherit; fill: currentColor; background: transparent; }'],
    ['un ancla', '<a href="#contenido">Ir al contenido</a>'],
    ['una referencia de SVG', '<use href="#diana" fill="url(#rayas)" />'],
    ['«red» en castellano', '<p>Sin conexión a la red</p>'],
    ['un comentario', '// ver #123\n/* color: white */\n * #fff'],
    ['un tipo', 'interface Props { color: string }'],
  ])('%s', (_name, source) => {
    expect(found(source)).toEqual([]);
  });

  it('tokens.css es el único lugar para los valores', () => {
    const source = '--color-accent: #1fc3e8;';
    expect(found(source, 'packages/web/src/styles/tokens.css')).toEqual([]);
    expect(found(source, 'packages/web/src/styles/index.css')).toEqual(['#1fc3e8']);
  });

  it('los tests quedan afuera', () => {
    expect(found("expect(color).toBe('#fff')", 'packages/web/src/App.test.tsx')).toEqual([]);
  });
});
