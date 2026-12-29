import { AppError } from '@bas/shared';
import { Pool } from 'pg';
import type { Database } from './database.ts';

const CONNECT_MS = 5000;

interface Options {
  url: string;
  /** Contra qué se verifica el servidor. Nulo: sin cifrar, solo en la propia máquina. */
  caCert: string | null;
  /** Se cortó una conexión que nadie usaba. No afecta a ningún pedido: el pool abre otra. */
  onIdleError: (error: Error) => void;
}

export interface PostgresDatabase extends Database {
  close(): Promise<void>;
}

export function connectPostgres({ url, caCert, onIdleError }: Options): PostgresDatabase {
  const pool = new Pool({
    connectionString: url,
    ssl: caCert !== null && { ca: caCert, rejectUnauthorized: true },
    connectionTimeoutMillis: CONNECT_MS,
  });
  pool.on('error', onIdleError);

  const connect = async () => {
    try {
      return await pool.connect();
    } catch (cause) {
      const error = new AppError('UNAVAILABLE');
      error.cause = cause;
      throw error;
    }
  };

  return {
    close: () => pool.end(),
    async transaction(run) {
      const client = await connect();
      let isBroken = false;
      // En uso, el pool no escucha los cortes de la conexión, y uno sin escuchar cierra el proceso.
      const onDrop = () => {
        isBroken = true;
      };
      client.on('error', onDrop);
      try {
        await client.query('begin');
        const result = await run({
          async query(sql, params) {
            const { rows, rowCount } = await client.query(sql, params);
            return { rows, rowCount: rowCount ?? 0 };
          },
        });
        // Si una consulta falló y nadie levantó el error, Postgres deshace sin avisar.
        const { command } = await client.query('commit');
        if (command !== 'COMMIT') throw new Error('la transacción se deshizo por un error callado');
        return result;
      } catch (error) {
        await client.query('rollback').catch(onDrop);
        throw error;
      } finally {
        client.off('error', onDrop);
        client.release(isBroken);
      }
    },
  };
}
