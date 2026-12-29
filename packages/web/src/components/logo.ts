/** El logo: círculos concéntricos, de afuera hacia adentro, en un `viewBox` de 48. docs/DISENO.md §5 */
export const LOGO_RADII = [24, 19, 14, 9, 4] as const;

/** El color de cada círculo, con el nombre de su token. */
export const LOGO_TONES = {
  /** Sobre blanco y sobre tinta. */
  brand: ['accent', 'surface', 'text', 'accent', 'surface'],
  /** Sobre cyan. */
  onAccent: ['text', 'accent', 'text', 'accent', 'text'],
  /** Un solo color, para imprimir o sobre un fondo cualquiera. */
  mono: ['text', 'surface', 'text', 'surface', 'text'],
} as const;

export type LogoTone = keyof typeof LOGO_TONES;
