/** Una transacción abierta. Los repositorios solo reciben esto: no pueden consultar por fuera. */
export interface Tx {
  query<Row = Record<string, unknown>>(
    sql: string,
    params?: unknown[],
  ): Promise<{ rows: Row[]; rowCount: number }>;
}

export interface Database {
  transaction<T>(run: (tx: Tx) => Promise<T>): Promise<T>;
}

/**
 * Corre `run` en una transacción que declara quién pide. Las políticas leen ese valor.
 * El `true` lo limita a la transacción: con el pooler, la próxima en esta conexión es de otra
 * persona. Sin sesión, `userId` es nulo y solo se ve lo público.
 */
export const withUser = <T>(
  db: Database,
  userId: string | null,
  run: (tx: Tx) => Promise<T>,
): Promise<T> =>
  db.transaction(async (tx) => {
    await tx.query("select set_config('app.user_id', $1, true)", [userId ?? '']);
    return run(tx);
  });
