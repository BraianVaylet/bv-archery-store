const BASE = 'https://interna.invalid';

/**
 * El destino después de ingresar, si es una ruta de la app. Se compara la dirección ya resuelta y
 * no el texto: el navegador borra tabulaciones, cambia `\` por `/` y resuelve los puntos.
 */
export function returnPath(value: string | null): string {
  if (!value?.startsWith('/') || !URL.canParse(value, BASE)) return '/';
  const { origin, pathname, search, hash } = new URL(value, BASE);
  if (origin !== BASE || pathname.startsWith('//')) return '/';
  return pathname + search + hash;
}

export const signInPath = (destination: string): string =>
  `/ingresar?${new URLSearchParams({ volver: destination })}`;
