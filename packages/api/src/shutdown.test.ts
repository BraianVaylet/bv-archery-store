import { createServer, type RequestListener, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { describe, expect, it } from 'vitest';
import { closeGracefully } from './shutdown.ts';

async function listen(handler: RequestListener): Promise<[Server, string]> {
  const server = createServer(handler);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  return [server, `http://127.0.0.1:${(server.address() as AddressInfo).port}`];
}

describe('apagado ordenado', () => {
  it('termina el pedido en curso y no acepta otros', async () => {
    let arrived = () => {};
    let release = () => {};
    const inFlight = new Promise<void>((resolve) => {
      arrived = resolve;
    });
    const [server, url] = await listen((_, response) => {
      release = () => response.end('listo');
      arrived();
    });
    const pending = fetch(url);
    await inFlight;

    const closing = closeGracefully(server, 5000);
    await expect(fetch(url)).rejects.toThrow();
    release();

    expect(await (await pending).text()).toBe('listo');
    await expect(closing).resolves.toBe(true);
  });

  it('no espera para siempre a uno colgado', async () => {
    let arrived = () => {};
    const inFlight = new Promise<void>((resolve) => {
      arrived = resolve;
    });
    const [server, url] = await listen(() => arrived());
    const hanging = fetch(url).catch(() => 'cortado');
    await inFlight;
    await expect(closeGracefully(server, 20)).resolves.toBe(false);
    expect(await hanging).toBe('cortado');
  });
});
