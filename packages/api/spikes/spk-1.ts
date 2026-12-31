/**
 * SPK-1, código descartable. En la base de desarrollo crea un esquema y un rol de prueba, responde
 * las preguntas 1, 2 y parte de la 3 y la 4, y borra lo que creó. No imprime claves ni direcciones.
 *
 *   node --env-file=.env packages/api/spikes/spk-1.ts
 */
import { randomBytes, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { connect } from 'node:net';
import { rootCertificates } from 'node:tls';
import { Client } from 'pg';
import { type Tx, withUser } from '../src/repositories/database.ts';
import { connectPostgres } from '../src/repositories/postgres.ts';

const ROLE = 'spk1_api';
const CLEANUP = `drop schema if exists spk1 cascade; drop role if exists ${ROLE}`;

const { DATABASE_ADMIN_URL = '', DATABASE_CA_CERT = '' } = process.env;
const { SUPABASE_URL = '', SUPABASE_SECRET_KEY = '' } = process.env;

function stop(reason: string): never {
  console.error(`No se probó nada: ${reason}`);
  process.exit(1);
}

const admin = URL.parse(DATABASE_ADMIN_URL);
if (!admin) stop('falta DATABASE_ADMIN_URL en .env, o la contraseña tiene símbolos sin codificar.');
if (/YOUR-PASSWORD/i.test(DATABASE_ADMIN_URL))
  stop('en DATABASE_ADMIN_URL falta reemplazar [YOUR-PASSWORD] por la contraseña.');
if (!admin.hostname.endsWith('.pooler.supabase.com') || admin.port !== '5432')
  stop('DATABASE_ADMIN_URL tiene que ser la de «Session pooler», con el puerto 5432.');
if (!DATABASE_CA_CERT.includes('BEGIN CERTIFICATE'))
  stop('falta DATABASE_CA_CERT en .env: el certificado entero, entre comillas dobles.');

admin.search = '';
const ref = admin.username.split('.')[1] ?? '';
const secrets = [admin.hostname, ref, admin.password, decodeURIComponent(admin.password)];
const clean = (text: string) =>
  secrets.filter(Boolean).reduce((result, secret) => result.replaceAll(secret, '***'), text);

let failures = 0;
function report(ok: boolean | null, question: string, detail: string) {
  if (ok === false) failures++;
  console.log(`${ok === null ? '·' : ok ? '✔' : '✘'} ${question}\n    ${clean(detail)}`);
}

const errorText = (error: unknown): string => {
  if (!(error instanceof Error)) return String(error);
  const code = 'code' in error ? `${error.code} ` : '';
  const cause = error.cause ? ` ← ${errorText(error.cause)}` : '';
  return `${code}${error.message}${cause}`;
};

const median = (values: number[]) => values.sort((a, b) => a - b)[values.length >> 1] ?? 0;

async function timed(run: () => Promise<unknown>): Promise<number> {
  const start = performance.now();
  await run();
  return performance.now() - start;
}

/** Un viaje de ida y vuelta exacto: el pedido de cifrado se contesta con una letra, sin usuario. */
async function roundTrip(host: string): Promise<number> {
  const socket = connect(6543, host).setNoDelay(true);
  await once(socket, 'connect');
  const ms = await timed(async () => {
    socket.write(Buffer.from([0, 0, 0, 8, 4, 210, 22, 47]));
    await once(socket, 'data');
  });
  socket.destroy();
  return ms;
}

const ssl = { ca: DATABASE_CA_CERT, rejectUnauthorized: true };
const url = new URL(admin);
url.port = '6543';
url.username = `${ROLE}.${ref}`;
url.password = randomBytes(32).toString('hex');
url.search = '';
secrets.push(url.password);

const [ana, beto] = [randomUUID(), randomUUID()];
const open = () => connectPostgres({ url: url.href, caCert: DATABASE_CA_CERT, onIdleError() {} });

const SEEN = `select pg_backend_pid() as pid, current_setting('app.user_id', true) as "user",
  (select coalesce(array_agg(owner::text), '{}') from spk1.notes) as owners`;
interface Seen {
  pid: number;
  user: string | null;
  owners: string[];
}
async function look(tx: Tx): Promise<Seen> {
  const [row] = (await tx.query<Seen>(SEEN)).rows;
  if (!row) throw new Error('la consulta no devolvió nada');
  return row;
}

async function connection() {
  const db = open();
  try {
    const { rows } = await db.transaction((tx) =>
      tx.query<{ role: string; bypass: boolean }>(
        'select rolname as role, rolbypassrls as bypass from pg_roles where rolname = current_user',
      ),
    );
    const { role, bypass } = rows[0] ?? {};
    report(
      role === ROLE && bypass === false,
      '1. Un rol propio entra por el pooler (6543), verificando el certificado',
      `entró como ${role}; saltea RLS: ${bypass ? 'sí' : 'no'}`,
    );
  } finally {
    await db.close();
  }

  const stranger = new Client({
    connectionString: url.href,
    ssl: { ca: rootCertificates[0], rejectUnauthorized: true },
  });
  const failure = await stranger.connect().then(
    () => null,
    (error: unknown) => error,
  );
  await stranger.end().catch(() => {});
  report(
    failure !== null && /CERT|ISSUER|SIGNATURE/i.test(errorText(failure)),
    '1. Con el certificado de otra autoridad no entra',
    failure ? errorText(failure) : 'entró igual: no se está verificando',
  );
}

async function isolation() {
  const [one, two] = [open(), open()];
  try {
    let shared = 0;
    let leaked = 0;
    for (let i = 0; i < 50; i++) {
      const first = await withUser(one, ana, look);
      const second = await two.transaction(look);
      if (first.pid === second.pid) shared++;
      if (second.user || second.owners.length > 0) leaked++;
    }
    report(
      leaked > 0 ? false : shared > 0 || null,
      '2. El usuario de una transacción no pasa a la siguiente',
      `50 pares, ${shared} en la misma conexión de la base, ${leaked} con datos ajenos` +
        (shared === 0 ? ': nunca se compartió, así que no prueba nada' : ''),
    );

    const pids = new Map<number, Set<string>>();
    const mixed = await Promise.all(
      Array.from({ length: 300 }, async (_, i) => {
        const [db, user] = i % 2 === 0 ? ([one, ana] as const) : ([two, beto] as const);
        const seen = await withUser(db, user, look);
        pids.set(seen.pid, (pids.get(seen.pid) ?? new Set()).add(user));
        return seen.owners.length !== 1 || seen.owners[0] !== user;
      }),
    );
    const wrong = mixed.filter(Boolean).length;
    const both = [...pids.values()].filter((users) => users.size === 2).length;
    report(
      wrong > 0 ? false : both > 0 || null,
      '2. Tampoco con 300 transacciones a la vez de dos usuarios',
      `${pids.size} conexiones de la base, ${both} usadas por los dos, ${wrong} respuestas ajenas`,
    );

    const { direct, elevated } = await two.transaction(async (tx) => ({
      direct: (await look(tx)).owners.length,
      elevated: (await tx.query<{ n: number }>('select spk1.count_all() as n')).rows[0]?.n,
    }));
    report(
      direct === 0 && elevated === 2,
      '2. Una función security definer ve las filas que RLS oculta',
      `hay 2 filas; el rol ve ${direct} y la función ${elevated}`,
    );

    const times: number[] = [];
    for (let i = 0; i < 30; i++) times.push(await timed(() => withUser(one, ana, look)));
    const trips: number[] = [];
    for (let i = 0; i < 15; i++) trips.push(await roundTrip(url.hostname));
    const [transaction, trip] = [median(times), median(trips)];
    report(
      null,
      '4. Desde esta máquina (medianas)',
      `un viaje ${trip.toFixed(1)} ms; una transacción de 4 viajes ${transaction.toFixed(1)} ms; ` +
        `sin los viajes quedan ${(transaction - 4 * trip).toFixed(1)} ms`,
    );

    // Va último: ensucia a propósito las conexiones del rol de prueba.
    let persisted = 0;
    for (let i = 0; i < 20; i++) {
      await one.transaction((tx) => tx.query("select set_config('app.user_id', $1, false)", [ana]));
      if ((await two.transaction(look)).user === ana) persisted++;
    }
    report(
      null,
      '2. Contraste: con set_config de sesión (false en vez de true)',
      `el otro cliente recibió el usuario ajeno ${persisted} de 20 veces`,
    );
  } finally {
    await Promise.all([one.close(), two.close()]);
  }
}

/** Gasta el cupo de códigos de una IP inventada y mira si otra lo comparte. No manda correos. */
async function forwardedIp() {
  const question = '3. Supabase Auth cuenta por la IP de Sb-Forwarded-For';
  if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) {
    report(null, question, 'sin probar: faltan SUPABASE_URL y SUPABASE_SECRET_KEY');
    return;
  }
  const attempt = async (ip: string) => {
    const response = await fetch(new URL('/auth/v1/verify', SUPABASE_URL), {
      method: 'POST',
      headers: {
        apikey: SUPABASE_SECRET_KEY,
        'content-type': 'application/json',
        'sb-forwarded-for': ip,
      },
      body: JSON.stringify({ type: 'email', email: 'nadie@example.com', token: '000000' }),
    });
    await response.arrayBuffer();
    return response.status;
  };
  const statuses: number[] = [];
  while (statuses.length < 80 && !statuses.includes(429)) {
    statuses.push(await attempt('203.0.113.10'));
  }
  const other = await attempt('203.0.113.20');
  const isLimited = statuses.at(-1) === 429;
  const isKeyWrong = statuses[0] === 401;
  report(
    isKeyWrong || !isLimited ? null : other !== 429,
    question,
    isKeyWrong
      ? 'sin probar: rechazó la clave secreta'
      : `primera IP: ${statuses[0]}, y ${statuses.at(-1)} en el intento ${statuses.length}; ` +
          `segunda IP enseguida: ${other}`,
  );
}

const owner = new Client({ connectionString: admin.href, ssl });
try {
  await owner.connect();
} catch (error) {
  stop(clean(errorText(error)));
}
try {
  await owner.query(CLEANUP);
  await owner.query(`
    create role ${ROLE} login password '${url.password}';
    create schema spk1;
    create table spk1.notes (owner uuid not null);
    alter table spk1.notes enable row level security;
    alter table spk1.notes force row level security;
    create policy own on spk1.notes for select to ${ROLE}
      using (owner = nullif(current_setting('app.user_id', true), '')::uuid);
    create function spk1.count_all() returns int language sql stable security definer
      set search_path = '' as 'select count(*)::int from spk1.notes';
    revoke execute on function spk1.count_all() from public;
    grant usage on schema spk1 to ${ROLE};
    grant select on spk1.notes to ${ROLE};
    grant execute on function spk1.count_all() to ${ROLE};
    insert into spk1.notes values ('${ana}'), ('${beto}');
  `);
  await connection();
  await isolation();
  await forwardedIp();
} catch (error) {
  report(false, 'Se cortó por un error', errorText(error));
} finally {
  await owner.query(CLEANUP).then(
    () => console.log('\nEsquema y rol de prueba borrados.'),
    (error) => {
      failures++;
      console.error(
        `\nNO se borraron el esquema spk1 y el rol ${ROLE}: ${clean(errorText(error))}`,
      );
    },
  );
  await owner.end();
}
process.exitCode = failures > 0 ? 1 : 0;
