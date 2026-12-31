import { mkdirSync, writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';
import { LOGO_RADII, LOGO_TONES } from '../packages/web/src/components/logo.ts';
import { rgb, token } from './tokens.ts';

/** Genera los íconos de la app desde el logo y los tokens: `pnpm iconos`. */

const PUBLIC = 'packages/web/public';

interface IconSize {
  size: number;
  /** Con fondo blanco y margen, para la pantalla de inicio. */
  opaque: boolean;
}

export const ICONS = [
  { file: 'icon-48.png', size: 48, opaque: false },
  { file: 'apple-touch-icon.png', size: 180, opaque: true },
] as const satisfies ({ file: string } & IconSize)[];

const circles = LOGO_RADII.map((radius, index) => ({
  radius,
  color: token(`--color-${LOGO_TONES.brand[index]}`),
}));

export const iconSvg = () =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">${circles
    .map(({ radius, color }) => `<circle cx="24" cy="24" r="${radius}" fill="${color}"/>`)
    .join('')}</svg>\n`;

/** Muestras por lado de cada píxel, para que los bordes salgan suaves. */
const SAMPLES = 8;

/** Las filas de un PNG RGBA, cada una con su byte de filtro en 0. */
export function iconPixels({ size, opaque }: IconSize): Buffer {
  const background = opaque ? [...rgb(token('--color-surface')), 255] : [0, 0, 0, 0];
  const scale = 48 / (size * (opaque ? 0.8 : 1));
  // Una vez por círculo: el ícono grande toma dos millones de muestras.
  const colors = circles.map(({ radius, color }) => ({ radius, rgba: [...rgb(color), 255] }));
  const colorAt = (x: number, y: number) => {
    const distance = Math.hypot(x - size / 2, y - size / 2) * scale;
    return colors.findLast(({ radius }) => distance <= radius)?.rgba ?? background;
  };

  const rowLength = size * 4 + 1;
  const pixels = Buffer.alloc(size * rowLength);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let [red, green, blue, opacity] = [0, 0, 0, 0];
      for (let sample = 0; sample < SAMPLES ** 2; sample++) {
        const [r = 0, g = 0, b = 0, alpha = 0] = colorAt(
          x + ((sample % SAMPLES) + 0.5) / SAMPLES,
          y + (Math.floor(sample / SAMPLES) + 0.5) / SAMPLES,
        );
        // Una muestra transparente no aporta color: si no, el borde se oscurece.
        const cover = alpha / 255;
        red += r * cover;
        green += g * cover;
        blue += b * cover;
        opacity += alpha;
      }
      const weight = opacity / 255 || 1;
      const pixel = [red / weight, green / weight, blue / weight, opacity / SAMPLES ** 2];
      pixels.set(pixel.map(Math.round), y * rowLength + 1 + x * 4);
    }
  }
  return pixels;
}

function chunk(type: string, data: Buffer): Buffer {
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, checksum]);
}

function iconPng(icon: IconSize): Buffer {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(icon.size, 0);
  header.writeUInt32BE(icon.size, 4);
  header.set([8, 6], 8); // 8 bits por canal, RGBA
  return Buffer.concat([
    Buffer.from('\x89PNG\r\n\x1a\n', 'latin1'),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(iconPixels(icon), { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

if (import.meta.main) {
  mkdirSync(PUBLIC, { recursive: true });
  writeFileSync(`${PUBLIC}/icon.svg`, iconSvg());
  for (const { file, ...icon } of ICONS) writeFileSync(`${PUBLIC}/${file}`, iconPng(icon));
  console.log(`iconos: ${ICONS.length + 1} archivos en ${PUBLIC}`);
}
