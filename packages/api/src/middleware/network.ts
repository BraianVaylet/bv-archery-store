import { createHmac } from 'node:crypto';
import { isIPv4, isIPv6 } from 'node:net';
import { createMiddleware } from 'hono/factory';
import type { AppEnv } from './context.ts';

export interface ClientIp {
  /** La que pone el proxy. Nula si no hay proxy, en la propia máquina. */
  header: string | null;
  hashSecret: string;
}

/** Los ocho grupos de una IPv6, sin ceros a la izquierda. `URL` la escribe siempre igual. */
function groupsOf(address: string): string[] {
  const text = URL.parse(`http://[${address}]`)?.hostname.slice(1, -1) ?? '';
  const [start = [], end = []] = text.split('::').map((part) => part.split(':').filter(Boolean));
  return [...start, ...Array(8 - start.length - end.length).fill('0'), ...end];
}

/**
 * La red de quien pide: su IPv4, o los primeros 64 bits de su IPv6. Un proveedor le da esa parte
 * entera a cada casa, así que contar por dirección no frenaría a nadie. Nulo si no es una IP.
 */
export function networkOf(address: string): string | null {
  if (isIPv4(address)) return address;
  // Con `%` es de una red local: no llega desde internet.
  if (!isIPv6(address) || address.includes('%')) return null;
  const groups = groupsOf(address);
  const [high = '', low = ''] = groups.slice(6);
  if (groups.slice(0, 6).join(':') === '0:0:0:0:0:ffff') {
    const bytes = Buffer.from(high.padStart(4, '0') + low.padStart(4, '0'), 'hex');
    return bytes.join('.');
  }
  return `${groups.slice(0, 4).join(':')}::/64`;
}

/**
 * Deja la red con hash: alcanza para contar y para seguir un abuso en los logs, y nadie más
 * adelante ve la IP. Con secreto, porque las IPv4 son pocas y sin él se prueban todas.
 */
export function identifyNetwork({ header, hashSecret }: ClientIp) {
  const hash = (network: string) =>
    createHmac('sha256', hashSecret).update(network).digest('hex').slice(0, 16);

  return createMiddleware<AppEnv>(async (c, next) => {
    const network = networkOf((header && c.req.header(header)) ?? '');
    c.set('ipHash', network && hash(network));
    await next();
  });
}
