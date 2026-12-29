import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { ICONS, iconPixels, iconSvg } from './icons.ts';

/** Ancho, alto y píxeles de un PNG propio: RGBA, sin filtros y con un solo bloque de datos. */
function readPng(file: string) {
  const png = readFileSync(file);
  const start = png.indexOf('IDAT') + 4;
  const length = png.readUInt32BE(start - 8);
  return {
    width: png.readUInt32BE(16),
    height: png.readUInt32BE(20),
    pixels: inflateSync(png.subarray(start, start + length)),
  };
}

const alphaAt = (pixels: Buffer, size: number, x: number, y: number) =>
  pixels[y * (size * 4 + 1) + 1 + x * 4 + 3];

describe('íconos', () => {
  it('el de la pestaña sale del logo y de los tokens', () => {
    expect(readFileSync('packages/web/public/icon.svg', 'utf8')).toBe(iconSvg());
    expect(iconSvg()).toContain('<circle cx="24" cy="24" r="24" fill="#1fc3e8"/>');
  });

  it.each(ICONS)('$file está al día', ({ file, size, opaque }) => {
    const { width, height, pixels } = readPng(`packages/web/public/${file}`);
    expect([width, height]).toEqual([size, size]);
    expect(pixels.equals(iconPixels({ size, opaque }))).toBe(true);
    // iOS pinta de negro lo transparente.
    expect(alphaAt(pixels, size, 0, 0)).toBe(opaque ? 255 : 0);
    expect(alphaAt(pixels, size, size / 2, size / 2)).toBe(255);
  });

  it('la página los enlaza', () => {
    const html = readFileSync('packages/web/index.html', 'utf8');
    for (const file of ['icon.svg', ...ICONS.map((icon) => icon.file)]) {
      expect(html).toContain(`href="/${file}"`);
    }
  });
});
