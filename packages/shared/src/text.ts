/**
 * Lo que no se ve: control, dirección de texto, ancho cero, rellenos que parecen un espacio y
 * medio emoji. Se salva U+FE0F, que es lo que hace que ❤️ salga en color.
 */
const INVISIBLE = /[\p{Cc}\p{Cf}\p{Cs}\u2800]|(?!\uFE0F)\p{Default_Ignorable_Code_Point}/gu;

/** Un renglón: sin invisibles, y cualquier tanda de espacios o saltos queda en uno. */
export const cleanLine = (text: string) =>
  text
    .replace(/[^\S\uFEFF]/g, ' ')
    .replace(INVISIBLE, '')
    .replace(/ +/g, ' ')
    .trim()
    .normalize();

/** Varios renglones: conserva los saltos de línea. */
export const cleanText = (text: string) =>
  text
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.replace(/\t/g, ' ').replace(INVISIBLE, '').trimEnd())
    .join('\n')
    .trim()
    .normalize();

/** Cuenta caracteres como `char_length` de Postgres. `length` cuenta dos por emoji. */
export const textLength = (text: string) => [...text].length;

export const truncate = (text: string, max: number) => [...text].slice(0, max).join('');
