import { spawnSync } from 'node:child_process';
import { createHash, createHmac, pbkdf2Sync, randomBytes } from 'node:crypto';
import { createInterface } from 'node:readline/promises';

/**
 * Le pone una contraseña nueva a `app_api`: `pnpm clave-base`, una vez por proyecto. Solo Windows.
 *
 * Supabase anota en sus logs cada `alter role`, con la contraseña incluida. Por eso se cifra acá,
 * como hace `\password` de psql: a la base solo llega algo que no sirve para entrar.
 * Nada secreto se escribe en la pantalla: va al portapapeles.
 */

const ITERATIONS = 4096;

/** Lo que Postgres guarda de una contraseña con `scram-sha-256` (RFC 5802 y 7677). */
export function scramVerifier(password: string, salt = randomBytes(16)): string {
  const salted = pbkdf2Sync(password, salt, ITERATIONS, 32, 'sha256');
  const hmac = (text: string) => createHmac('sha256', salted).update(text).digest();
  const storedKey = createHash('sha256').update(hmac('Client Key')).digest('base64');
  const serverKey = hmac('Server Key').toString('base64');
  return `SCRAM-SHA-256$${ITERATIONS}:${salt.toString('base64')}$${storedKey}:${serverKey}`;
}

/** El identificador del proyecto: en el pooler viaja pegado al usuario. */
export const projectOf = (shown: string) => URL.parse(shown.trim())?.username.split('.')[1] || null;

/** `DATABASE_URL` de la API, desde la dirección que muestra «Connect». Nula si es otra. */
export function apiAddress(shown: string, password: string): string | null {
  const url = URL.parse(shown.trim());
  const project = projectOf(shown);
  if (!url || !project) return null;
  if (!url.hostname.endsWith('.pooler.supabase.com') || url.port !== '6543') return null;
  return `postgresql://app_api.${project}:${password}@${url.host}/postgres`;
}

function copy(text: string) {
  const { status } = spawnSync('clip', { input: text });
  if (status !== 0) throw new Error('No se pudo usar el portapapeles.');
}

async function main() {
  const terminal = createInterface({ input: process.stdin, output: process.stdout });
  // En base64url: no hay símbolos que codificar en la dirección.
  const password = randomBytes(32).toString('base64url');
  try {
    const shown = await terminal.question(
      'En el panel, Connect › Transaction pooler. Pegá esa dirección, tal como aparece:\n> ',
    );
    const address = apiAddress(shown, password);
    if (!address) {
      throw new Error('Esa no es la del Transaction pooler (puerto 6543). No se cambió nada.');
    }

    // También con Ctrl + C o un error: lo último copiado es la contraseña.
    process.on('exit', () => spawnSync('clip', { input: ' ' }));
    copy(`alter role app_api password '${scramVerifier(password)}';`);
    await terminal.question(
      '\n1. El SQL está en el portapapeles. Abrí esta página, pegalo y tocá Run:\n' +
        `   https://supabase.com/dashboard/project/${projectOf(shown)}/sql/new\n` +
        '   Cuando diga «Success», volvé y apretá Enter. ',
    );

    copy(`DATABASE_URL=${address}`);
    await terminal.question(
      '\n2. Ahora está la línea DATABASE_URL, con la contraseña adentro.\n' +
        '   archery-dev: pegala en .env, en lugar de la que haya.\n' +
        '   archery-prod: guardala en tu gestor de contraseñas. No va en .env.\n' +
        '   Cuando esté guardada, apretá Enter: se borra del portapapeles. No cierres la ventana antes. ',
    );
    console.log('\nListo.');
  } finally {
    terminal.close();
  }
}

if (import.meta.main) {
  await main().catch((error: unknown) => {
    console.error(`\n${error instanceof Error ? error.message : error}`);
    process.exitCode = 1;
  });
}
