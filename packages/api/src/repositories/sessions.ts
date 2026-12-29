import type { Tx } from './database.ts';

/** Quién está detrás de una sesión. */
export interface SessionUser {
  id: string;
  displayName: string;
  email: string;
}

export async function createSession(tx: Tx, idHash: Uint8Array, userId: string): Promise<void> {
  await tx.query('select app.session_create($1, $2)', [idHash, userId]);
}

/** Nulo si no existe o venció. También anota el uso. */
export async function resolveSession(tx: Tx, idHash: Uint8Array): Promise<SessionUser | null> {
  const { rows } = await tx.query<SessionUser>(
    `select user_id as id, display_name as "displayName", email from app.session_resolve($1)`,
    [idHash],
  );
  return rows[0] ?? null;
}

export async function revokeSession(tx: Tx, idHash: Uint8Array): Promise<void> {
  await tx.query('select app.session_revoke($1)', [idHash]);
}

export async function revokeUserSessions(tx: Tx, userId: string): Promise<void> {
  await tx.query('select app.session_revoke_all($1)', [userId]);
}
