/**
 * Catálogos: código que se guarda → texto que se muestra, en el orden en que se muestran.
 * Los valores salen de docs/FUNCIONAL.md §5; un test compara los dos.
 */

export const CATEGORIES = {
  bows: 'Arcos',
  arrows: 'Flechas',
  sights: 'Miras',
  scopes: 'Scopes',
  stabilizers: 'Estabilizadores',
  releases: 'Disparadores',
  rests: 'Rest',
  bags: 'Bolsos',
  compound_accessories: 'Accesorios para arcos compuestos',
  bow_accessories: 'Accesorios para arcos',
  archer_accessories: 'Accesorios para el arquero',
  weights: 'Pesos',
  other: 'Otros',
} as const;
export type Category = keyof typeof CATEGORIES;

export const DISCIPLINES = {
  compound_open: 'Compuesto Libre',
  compound_hunter: 'Compuesto Cazador',
  barebow: 'Raso',
  recurve: 'Recurvo',
  traditional: 'Tradicional',
  longbow: 'Longbow',
} as const;
export type Discipline = keyof typeof DISCIPLINES;

export const CONDITIONS = {
  new: 'Nuevo',
  like_new: 'Como nuevo',
  used: 'Usado',
} as const;
export type Condition = keyof typeof CONDITIONS;

export const HANDS = {
  right: 'Diestro',
  left: 'Zurdo',
  both: 'Ambos',
} as const;
export type Hand = keyof typeof HANDS;

/** Letras de ISO 3166-2:AR. */
export const PROVINCES = {
  B: 'Buenos Aires',
  C: 'CABA',
  K: 'Catamarca',
  H: 'Chaco',
  U: 'Chubut',
  X: 'Córdoba',
  W: 'Corrientes',
  E: 'Entre Ríos',
  P: 'Formosa',
  Y: 'Jujuy',
  L: 'La Pampa',
  F: 'La Rioja',
  M: 'Mendoza',
  N: 'Misiones',
  Q: 'Neuquén',
  R: 'Río Negro',
  A: 'Salta',
  J: 'San Juan',
  D: 'San Luis',
  Z: 'Santa Cruz',
  S: 'Santa Fe',
  G: 'Santiago del Estero',
  V: 'Tierra del Fuego',
  T: 'Tucumán',
} as const;
export type Province = keyof typeof PROVINCES;

/** Puntaje de una calificación, de peor a mejor. */
export const SCORES = {
  1: 'Mala',
  2: 'Regular',
  3: 'Bien',
  4: 'Muy bien',
  5: 'Excelente',
} as const;
export type Score = keyof typeof SCORES;

export const CURRENCIES = ['ARS', 'USD'] as const;
export type Currency = (typeof CURRENCIES)[number];
export const CURRENCY_NAMES = { ARS: 'pesos', USD: 'dólares' } as const satisfies Record<
  Currency,
  string
>;

export const LISTING_STATUSES = ['active', 'sold', 'deleted'] as const;
export type ListingStatus = (typeof LISTING_STATUSES)[number];

/** Los códigos de un catálogo, en orden y con su tipo. Es la forma que espera `z.enum`. */
export const codesOf = <Code extends string>(catalog: Readonly<Record<Code, string>>) =>
  Object.keys(catalog) as [Code, ...Code[]];
