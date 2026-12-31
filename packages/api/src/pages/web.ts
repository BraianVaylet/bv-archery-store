import { existsSync, globSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { PAGE_PATHS } from '@bas/shared';
import { type Context, Hono, type NotFoundHandler } from 'hono';
import { accepts } from 'hono/accepts';
import { etag } from 'hono/etag';
import { createMiddleware } from 'hono/factory';
import { getMimeType } from 'hono/utils/mime';
import type { AppEnv } from '../middleware/context.ts';
import { handleNotFound } from '../middleware/errors.ts';

interface Asset {
  type: string;
  cacheControl: string;
  plain: Uint8Array<ArrayBuffer>;
  gzip: Uint8Array<ArrayBuffer> | null;
}

/** La web construida, en memoria. */
export interface Web {
  index: Asset;
  /** Por dirección. Lo que no está acá no se sirve: el pedido nunca llega al disco. */
  files: Map<string, Asset>;
}

/** Vite les pone un hash en el nombre: si cambia el contenido, cambia la dirección. */
const FOREVER = 'public, max-age=31536000, immutable';
const ALWAYS_CHECK = 'no-cache';

const INDEX = 'index.html';
const COMPRESSIBLE = /^text\/|^image\/svg|json/;
/** Direcciones que nunca abre una persona: si no existen, el error va en JSON. */
const NOT_PAGES = /^\/(api|media|assets)\//;

function readAsset(folder: string, file: string): Asset {
  const plain = readFileSync(join(folder, file));
  const type = getMimeType(file) ?? 'application/octet-stream';
  return {
    type,
    cacheControl: file.startsWith('assets/') ? FOREVER : ALWAYS_CHECK,
    plain,
    gzip: COMPRESSIBLE.test(type) ? gzipSync(plain) : null,
  };
}

/** Nulo si no está construida: en desarrollo la sirve Vite. */
export function readWeb(folder: string): Web | null {
  if (!existsSync(join(folder, INDEX))) return null;
  const files = globSync('**/*', { cwd: folder })
    .filter((file) => file !== INDEX && statSync(join(folder, file)).isFile())
    .map((file) => file.replaceAll('\\', '/'))
    .map((file) => [`/${file}`, readAsset(folder, file)] as const);
  return { index: readAsset(folder, INDEX), files: new Map(files) };
}

function send(c: Context, asset: Asset, status: 200 | 404 = 200) {
  c.header('Content-Type', asset.type);
  c.header('Cache-Control', asset.cacheControl);
  if (!asset.gzip) return c.body(asset.plain, status);

  c.header('Vary', 'Accept-Encoding');
  const encoding = accepts(c, { header: 'Accept-Encoding', supports: ['gzip'], default: '' });
  if (!encoding) return c.body(asset.plain, status);
  c.header('Content-Encoding', encoding);
  return c.body(asset.gzip, status);
}

/** docs/SEGURIDAD.md §5: quien tiene el link puede calificar, así que ni buscadores ni otros sitios. */
const keepPrivate = createMiddleware(async (c, next) => {
  await next();
  c.header('Referrer-Policy', 'no-referrer');
  c.header('X-Robots-Tag', 'noindex');
});

/** Cada pantalla y cada archivo es una ruta: así los logs anotan `/calificar/:token` y no el link. */
export function webRoutes({ index, files }: Web) {
  const routes = new Hono<AppEnv>();
  // Por fuera de `etag`, que en un 304 borra las cabeceras propias.
  routes.use('/calificar/*', keepPrivate);
  const unlessSame = etag();
  for (const path of PAGE_PATHS) routes.get(path, unlessSame, (c) => send(c, index));
  for (const [path, asset] of files) routes.get(path, unlessSame, (c) => send(c, asset));
  return routes;
}

/** FUN-A4: una dirección que no existe muestra la web, que lo explica, con estado 404. */
export const webNotFound =
  ({ index }: Web): NotFoundHandler<AppEnv> =>
  (c) => {
    const isPage = ['GET', 'HEAD'].includes(c.req.method) && !NOT_PAGES.test(c.req.path);
    return isPage ? send(c, index, 404) : handleNotFound(c);
  };
