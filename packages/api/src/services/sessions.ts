import { createHash } from 'node:crypto';
import { randomToken } from '../infra/random.ts';
import { type Database, withUser } from '../repositories/database.ts';
import {
  createSession,
  resolveSession,
  revokeSession,
  revokeUserSessions,
  type SessionUser,
} from '../repositories/sessions.ts';

export type { SessionUser };

const TOKEN = /^[\w-]{43}$/;

/** Quien lea la base no puede ingresar con lo que encuentre. Sin sal: el valor ya es al azar. */
const hash = (token: string) => createHash('sha256').update(token).digest();

export interface Sessions {
  /** Devuelve el valor de la cookie: es la única vez que existe fuera del navegador. */
  open(userId: string): Promise<string>;
  resolve(token: string): Promise<SessionUser | null>;
  close(token: string): Promise<void>;
  closeAll(userId: string): Promise<void>;
}

export const createSessions = (db: Database): Sessions => ({
  async open(userId) {
    const token = randomToken();
    await withUser(db, null, (tx) => createSession(tx, hash(token), userId));
    return token;
  },
  async resolve(token) {
    if (!TOKEN.test(token)) return null;
    return withUser(db, null, (tx) => resolveSession(tx, hash(token)));
  },
  async close(token) {
    if (!TOKEN.test(token)) return;
    await withUser(db, null, (tx) => revokeSession(tx, hash(token)));
  },
  closeAll: (userId) => withUser(db, null, (tx) => revokeUserSessions(tx, userId)),
});
