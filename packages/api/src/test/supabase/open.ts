import { randomUUID } from 'node:crypto';
import { randomToken } from '../../infra/random.ts';
import type { Database, Tx } from '../../repositories/database.ts';
import { connectPostgres } from '../../repositories/postgres.ts';
import { assertDevelopment, readProject } from './project.ts';

/**
 * Solo de esta suite: al terminar se borran todas sus cuentas. `.test` está reservado, así que
 * ninguna persona puede tener un correo de acá.
 */
const DOMAIN = '@suite.ejemplo.test';

interface Request {
  method?: string;
  body?: unknown;
  /** Pide como una cuenta común, no con los permisos de la clave secreta. */
  token?: string;
  /** Sin ninguna clave: lo que puede hacer cualquiera que conozca la dirección. */
  isAnonymous?: boolean;
}

/** El proyecto de desarrollo, abierto y limpio. Se niega si no es ese. */
export async function openProject() {
  const { ref, databaseUrl, adminUrl, caCert, supabaseUrl, secretKey } = readProject(process.env);
  const connect = (url: string) => connectPostgres({ url, caCert, onIdleError() {} });

  const owner = connect(adminUrl);
  const admin = {
    query: <Row>(sql: string, params?: unknown[]) =>
      owner.transaction((tx) => tx.query<Row>(sql, params)),
    transaction: <T>(run: (tx: Tx) => Promise<T>) => owner.transaction(run),
  };
  await assertDevelopment(admin, ref).catch(async (error: unknown) => {
    await owner.close();
    throw error;
  });

  const clean = async () => {
    await admin.query('delete from auth.users where email like $1', [`%${DOMAIN}`]);
    // Al borrar las cuentas, las fotos de prueba pasan a la cola de archivos por borrar.
    await admin.query(`delete from app.storage_trash where storage_key like 'prueba/%'`);
  };
  await clean();
  const app = connect(databaseUrl);

  const request = (
    path: string,
    { method = 'GET', body, token, isAnonymous = false }: Request = {},
  ) => {
    const isFile = body instanceof Blob;
    return fetch(new URL(path, supabaseUrl), {
      method,
      headers: {
        ...(!isAnonymous && { apikey: secretKey }),
        ...(token && { authorization: `Bearer ${token}` }),
        ...(body !== undefined && { 'content-type': isFile ? body.type : 'application/json' }),
      },
      ...(body !== undefined && { body: isFile ? body : JSON.stringify(body) }),
    });
  };

  return {
    /** Como la API: rol `app_api`, por el pooler. */
    app: app as Database,
    /** Como dueño de las tablas: para preparar datos y mirar lo que la API no puede. */
    admin,
    request,
    newCredentials: () => ({
      email: `persona-${randomUUID()}${DOMAIN}`,
      password: randomToken(),
    }),
    async close() {
      await clean().finally(() => Promise.all([app.close(), owner.close()]));
    },
  };
}

export type OpenProject = Awaited<ReturnType<typeof openProject>>;

/** Una cuenta verificada, con su perfil. No manda correos. */
export async function createAccount(project: OpenProject, displayName: string): Promise<string> {
  const response = await project.request('/auth/v1/admin/users', {
    method: 'POST',
    body: { ...project.newCredentials(), email_confirm: true },
  });
  if (!response.ok) throw new Error(`Supabase Auth no creó la cuenta: ${response.status}`);
  const { id } = (await response.json()) as { id: string };
  await project.admin.query(
    `insert into app.profiles (id, display_name, terms_version, terms_accepted_at)
     values ($1, $2, '1', now())`,
    [id, displayName],
  );
  return id;
}
