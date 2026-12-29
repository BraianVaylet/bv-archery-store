import type { Server } from 'node:http';

/**
 * Deja de aceptar pedidos y espera a los que están en curso. Pasado `timeoutMs` corta los que
 * queden. Devuelve si todos terminaron solos.
 */
export function closeGracefully(server: Server, timeoutMs: number): Promise<boolean> {
  return new Promise((resolve) => {
    let finished = true;
    const timer = setTimeout(() => {
      finished = false;
      server.closeAllConnections();
    }, timeoutMs);
    server.close(() => {
      clearTimeout(timer);
      resolve(finished);
    });
  });
}
