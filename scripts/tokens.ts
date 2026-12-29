import { readFileSync } from 'node:fs';

export const tokensCss = readFileSync('packages/web/src/styles/tokens.css', 'utf8');

const tokens = new Map(
  [...tokensCss.matchAll(/^\s*(--[\w-]+):\s*([^;]+);/gm)].map(([, name = '', value = '']) => [
    name,
    value.trim(),
  ]),
);

export const tokenNames = [...tokens.keys()];

export function token(name: string): string {
  const value = tokens.get(name);
  if (!value) throw new Error(`tokens.css no define ${name}`);
  return value;
}

/** Rojo, verde y azul, de 0 a 255. */
export const rgb = (hex: string): number[] =>
  [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16));
