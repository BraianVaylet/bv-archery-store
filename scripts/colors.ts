import { globSync, readFileSync } from 'node:fs';
import { isTest, type SourceFile, withoutComments } from './layers.ts';

/** Verifica que ningún color esté escrito fuera de `tokens.css`: docs/DISENO.md §2. */

export interface ColorLiteral {
  path: string;
  line: number;
  literal: string;
}

const TOKENS = 'packages/web/src/styles/tokens.css';

/** Los nombres de CSS Color 4. */
const NAMES = `
  aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet
  brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan
  darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen
  darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey
  darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite
  forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew
  hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue
  lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon
  lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime
  limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple
  mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue
  mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid
  palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum
  powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen
  seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal
  thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen`
  .trim()
  .split(/\s+/)
  .join('|');

/** Las paletas que trae Tailwind. Están borradas: usar una no pinta nada. */
const PALETTES = `
  slate gray zinc neutral stone mauve olive mist taupe red orange amber yellow lime green emerald
  teal cyan sky blue indigo violet purple fuchsia pink rose`
  .trim()
  .split(/\s+/)
  .join('|');

/** Un nombre solo cuenta como valor de una propiedad de color: «red» también es una palabra. */
const COLOR_PROPERTY =
  /(?:color|fill|stroke|background|border[\w-]*|outline|shadow)["']?\s*[:=]\s*\{?["'`]?[^;{}<>"'`]*/;

const LITERALS = [
  /#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{3,4})(?![\w-])/gi,
  /\b(?:rgba?|hsla?|hwb|oklab|oklch|lab|lch)\(/gi,
  /\bcolor\((?=\s*(?:from|srgb|display-p3|a98|prophoto|rec2020|xyz))/gi,
  new RegExp(`(?<=${COLOR_PROPERTY.source})(?<![\\w-])(?:${NAMES})(?![\\w-])`, 'gi'),
  // Clases de Tailwind: `text-white`, `bg-[tomato]`, `border-t-red-500`.
  new RegExp(`\\b(?:[a-z]+-)+(?:white|black|\\[(?:${NAMES})\\])(?![\\w-])`, 'g'),
  new RegExp(`\\b(?:[a-z]+-)+(?:${PALETTES})-(?:50|[1-9]\\d0)(?![\\w-])`, 'g'),
];

export function checkColors(files: SourceFile[]): ColorLiteral[] {
  return files
    .filter(({ path }) => path !== TOKENS && !isTest(path))
    .flatMap(({ path, source }) => {
      const code = withoutComments(source);
      return LITERALS.flatMap((pattern) => [...code.matchAll(pattern)])
        .sort((a, b) => a.index - b.index)
        .map((match) => ({
          path,
          line: code.slice(0, match.index).split('\n').length,
          literal: match[0],
        }));
    });
}

if (import.meta.main) {
  const files = globSync('packages/web/src/**/*.{ts,tsx,css}').map((file) => ({
    path: file.replaceAll('\\', '/'),
    source: readFileSync(file, 'utf8'),
  }));
  const literals = checkColors(files);
  for (const { path, line, literal } of literals) {
    console.error(`${path}:${line}  ${literal}  los colores salen de ${TOKENS}`);
  }
  if (files.length === 0) console.error('colores: no se encontraron archivos para revisar');
  if (literals.length > 0 || files.length === 0) process.exit(1);
  console.log(`colores: ${files.length} archivos sin colores literales`);
}
