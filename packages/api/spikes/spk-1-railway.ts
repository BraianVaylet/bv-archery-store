/**
 * SPK-1, código descartable: una función de Railway que responde qué cabeceras llegan y cuánto
 * tarda un viaje hasta el pooler. No usa claves ni guarda nada. A quien llama le muestra solo
 * sus propias cabeceras de red.
 */
import { once } from 'node:events';
import { connect } from 'node:net';

declare const Bun: {
  env: Record<string, string | undefined>;
  serve(options: { port: number; fetch(request: Request): Promise<Response> }): unknown;
};

const POOLER = 'aws-0-us-east-1.pooler.supabase.com';
const NETWORK = /ip|forward|client|edge|envoy|cdn|cf-|via/i;

async function roundTrip(): Promise<number> {
  const socket = connect(6543, POOLER).setNoDelay(true);
  await once(socket, 'connect');
  const start = performance.now();
  socket.write(Buffer.from([0, 0, 0, 8, 4, 210, 22, 47]));
  await once(socket, 'data');
  const ms = performance.now() - start;
  socket.destroy();
  return ms;
}

Bun.serve({
  port: Number(Bun.env.PORT ?? 3000),
  async fetch(request) {
    const { pathname } = new URL(request.url);
    if (pathname === '/headers') {
      return Response.json([...request.headers].filter(([name]) => NETWORK.test(name)));
    }
    if (pathname === '/latency') {
      const trips: number[] = [];
      for (let i = 0; i < 15; i++) trips.push(await roundTrip());
      trips.sort((a, b) => a - b);
      return Response.json({
        region: Bun.env.RAILWAY_REPLICA_REGION,
        ms: { min: trips[0], median: trips[7], max: trips[14] },
      });
    }
    return new Response(null, { status: 404 });
  },
});
