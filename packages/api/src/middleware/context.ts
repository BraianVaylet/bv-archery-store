import type { SessionUser } from '../services/sessions.ts';

/** Lo que los middleware le dejan a cada pedido. */
export interface AppEnv {
  Variables: {
    /** Va en la respuesta de error y en el log: es lo que una persona puede informar. */
    requestId: string;
    /** De qué red viene. Nulo si el proxy no lo dijo. */
    ipHash: string | null;
    /** Falta si la ruta no leyó la sesión; nulo si la leyó y no hay. */
    user?: SessionUser | null;
  };
}
