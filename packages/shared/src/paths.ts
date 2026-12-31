/**
 * El mapa de pantallas de specs/000-fundaciones. El servidor devuelve la web en cada una y pone 404
 * en cualquier otra dirección. Dos tests lo comparan con la spec y con las rutas de la web.
 */
export const PAGE_PATHS = [
  '/',
  '/filtros',
  '/p/:shortId/:slug?',
  '/vendedor/:sellerId',
  '/calificar/:token',
  '/terminos',
  '/privacidad',
  '/ingresar',
  '/crear-cuenta',
  '/verificar',
  '/recuperar',
  '/vender',
  '/vender/listo/:shortId',
  '/mis-ventas',
  '/mis-ventas/:id/editar',
  '/cuenta',
] as const;

/** `/p/:shortId/whatsapp` es la redirección al vendedor: un slug no puede ocupar ese lugar. */
const RESERVED_SLUG = 'whatsapp';

const slugify = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** `/p/aB3dE6gH9j/mira-shibuya`. El slug es decorativo: la publicación se busca por `shortId`. */
export function listingPath({ shortId, title }: { shortId: string; title: string }): string {
  const slug = slugify(title);
  return slug && slug !== RESERVED_SLUG ? `/p/${shortId}/${slug}` : `/p/${shortId}`;
}
