import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { type OpenProject, openProject } from './open.ts';

let project: OpenProject;
const file = `prueba/${randomUUID()}.webp`;
const upload = (path: string, type: string, token = '') =>
  project.request(`/storage/v1/object/photos/${path}`, {
    method: 'POST',
    body: new Blob(['no es una foto'], { type }),
    token,
  });

/** El token de una cuenta común. La API lo descarta; acá sirve para probar qué abriría. */
async function signIn(): Promise<string> {
  const credentials = project.newCredentials();
  const post = async (path: string, body: unknown) => {
    const response = await project.request(path, { method: 'POST', body });
    expect(response.status, path).toBe(200);
    return (await response.json()) as { access_token: string };
  };
  await post('/auth/v1/admin/users', { ...credentials, email_confirm: true });
  return (await post('/auth/v1/token?grant_type=password', credentials)).access_token;
}

beforeAll(async () => {
  project = await openProject();
});
afterAll(async () => {
  await project?.request(`/storage/v1/object/photos/${file}`, { method: 'DELETE' });
  await project?.close();
});

describe('INF-4: el bucket de las fotos', () => {
  it('es privado: con la clave secreta se lee, y sin ella no', async () => {
    expect((await upload(file, 'image/webp')).status).toBe(200);
    expect((await project.request(`/storage/v1/object/photos/${file}`)).status).toBe(200);

    const open = await project.request(`/storage/v1/object/public/photos/${file}`, {
      isAnonymous: true,
    });
    expect(open.ok).toBe(false);
  });

  it('una cuenta común no lee, no sube y no ve la lista', async () => {
    const token = await signIn();
    expect((await project.request('/auth/v1/user', { token })).status, 'el token sirve').toBe(200);

    expect((await project.request(`/storage/v1/object/photos/${file}`, { token })).ok).toBe(false);
    expect((await upload(`prueba/${randomUUID()}`, 'image/webp', token)).ok).toBe(false);
    const list = await project.request('/storage/v1/object/list/photos', {
      method: 'POST',
      body: { prefix: 'prueba' },
      token,
    });
    expect(list.ok ? await list.json() : []).toEqual([]);
  });

  it.each(['text/html', 'image/svg+xml'])('no admite %s', async (type) => {
    expect((await upload(`prueba/${randomUUID()}`, type)).ok).toBe(false);
  });

  it('RLS está habilitada y no hay políticas que le abran los archivos a nadie', async () => {
    const { rows } = await project.admin.query(
      `select relname, relrowsecurity as protected,
              (select count(*)::int from pg_policies
               where schemaname = 'storage' and tablename = relname) as policies
       from pg_class where oid in ('storage.buckets'::regclass, 'storage.objects'::regclass)
       order by relname`,
    );
    expect(rows).toEqual([
      { relname: 'buckets', protected: true, policies: 0 },
      { relname: 'objects', protected: true, policies: 0 },
    ]);
  });
});
