import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { rows, section } from './docs.ts';

const css = readFileSync('packages/web/src/styles/tokens.css', 'utf8');
const tokens = new Map(
  [...css.matchAll(/^\s*(--[\w-]+):\s*([^;]+);/gm)].map(([, name = '', value = '']) => [
    name,
    value.trim(),
  ]),
);

const token = (name: string) => {
  const value = tokens.get(name);
  if (!value) throw new Error(`tokens.css no define ${name}`);
  return value;
};

/** Luminancia relativa de WCAG 2.2. */
function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((start) => {
    const channel = Number.parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [light = 0, dark = 0] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

const plain = (cell = '') => cell.replace(/[`*]/g, '');
const decimal = (cell = '') => Number(plain(cell).replace(',', '.'));

describe('docs/DISENO.md §2', () => {
  const documented = rows(section('docs/DISENO.md', '2.'))
    .filter(([name]) => name?.startsWith('`--'))
    .map(([name, value]) => [plain(name), plain(value).toLowerCase()] as const);

  it('los tokens son los documentados', () => {
    expect(documented.length).toBeGreaterThan(25);
    expect(Object.fromEntries(documented.map(([name]) => [name, tokens.get(name)]))).toEqual(
      Object.fromEntries(documented),
    );
  });

  it('no hay colores sin documentar', () => {
    const names = documented.map(([name]) => name);
    const colors = [...tokens.keys()].filter((name) => /^--(color|score)-/.test(name));
    expect(colors.filter((name) => name !== '--color-*' && !names.includes(name))).toEqual([]);
  });

  it('la paleta de Tailwind está borrada', () => {
    expect(css).toMatch(/--color-\*:\s*initial;/);
  });
});

describe('docs/DISENO.md §3', () => {
  const pairs = rows(section('docs/DISENO.md', '3.'))
    .slice(1)
    .map(([pair, color, background, ratio, minimum, verdict]) => ({
      pair: plain(pair),
      color: token(`--color-${plain(color)}`),
      background: token(`--color-${plain(background)}`),
      ratio: decimal(ratio),
      minimum: decimal(minimum),
      passes: verdict === 'Pasa',
    }));

  it('la tabla se leyó entera', () => {
    expect(pairs.filter(({ passes }) => passes)).toHaveLength(9);
    expect(pairs).toHaveLength(11);
  });

  it.each(pairs)('$pair', ({ color, background, ratio, minimum, passes }) => {
    const actual = contrast(color, background);
    expect(actual).toBeCloseTo(ratio, 2);
    if (passes) expect(actual).toBeGreaterThanOrEqual(minimum);
    else expect(actual).toBeLessThan(minimum);
  });
});

describe('docs/DISENO.md §4', () => {
  /** Tamaño en px con la letra del sistema en 16, para un ancho de pantalla. */
  function sizeAt(name: string, width: number): number {
    const units = { rem: 16, vw: width / 100 };
    const px = (sum: string) =>
      sum
        .split(' + ')
        .map((term) => {
          const [, number, unit] = term.trim().match(/^([\d.]+)(rem|vw)$/) ?? [];
          if (!number || !unit) throw new Error(`${name}: no se entiende «${term}»`);
          return Number(number) * units[unit as keyof typeof units];
        })
        .reduce((a, b) => a + b, 0);
    const value = token(name);
    const [min, preferred, max] = value.match(/^clamp\((.+)\)$/)?.[1]?.split(',') ?? [];
    return min && preferred && max
      ? Math.min(Math.max(px(min), px(preferred)), px(max))
      : px(value);
  }

  const sizes = rows(section('docs/DISENO.md', '4.'))
    .slice(1)
    .map(([use = '', name, phone = '', desktop = '']) => ({
      use,
      name: plain(name),
      phone: phone.split('–').map(Number),
      desktop: desktop.split('–').map(Number),
    }));

  it.each(sizes)('$use', ({ name, phone, desktop }) => {
    for (const [range, widths] of [
      [phone, [320, 360, 480]],
      [desktop, [1280, 1920]],
    ] as const) {
      for (const width of widths) {
        const size = sizeAt(name, width);
        expect(size).toBeGreaterThanOrEqual(range[0] ?? Number.NaN);
        expect(size).toBeLessThanOrEqual(range.at(-1) ?? Number.NaN);
      }
    }
  });
});
