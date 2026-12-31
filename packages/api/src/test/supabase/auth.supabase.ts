import { LIMITS } from '@bas/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createListing } from '../factories.ts';
import { createAccount, type OpenProject, openProject } from './open.ts';

/** Cuánto vale un código. Se carga en el panel: Authentication › Sign In / Providers › Email. */
const CODE_MINUTES = 15;

let project: OpenProject;
beforeAll(async () => {
  project = await openProject();
});
afterAll(() => project?.close());

const post = async (path: string, body: unknown) => {
  const response = await project.request(path, { method: 'POST', body });
  const json = (await response.json()) as Record<string, unknown>;
  return { status: response.status, error: json.error_code, json };
};

/** Un registro sin verificar, con el código que iría en el correo. No lo manda. */
async function signUp() {
  const credentials = project.newCredentials();
  const { status, json } = await post('/auth/v1/admin/generate_link', {
    type: 'signup',
    ...credentials,
  });
  expect(status).toBe(200);
  const { id, email_otp: code } = json as { id: string; email_otp: string };
  return { ...credentials, id, code };
}

describe('INF-4: ajustes de Supabase Auth', () => {
  it('se entra solo con correo, y hay que verificarlo', async () => {
    const response = await project.request('/auth/v1/settings');
    const settings = (await response.json()) as Record<string, unknown>;
    expect(settings).toMatchObject({ disable_signup: false, mailer_autoconfirm: false });
    const enabled = Object.entries(settings.external as Record<string, boolean>)
      .filter(([, isEnabled]) => isEnabled)
      .map(([provider]) => provider);
    expect(enabled).toEqual(['email']);
  });

  it('CTA-A3: el código tiene 6 dígitos y sin él no se ingresa', async () => {
    const { email, password, code } = await signUp();
    expect(code).toMatch(new RegExp(`^\\d{${LIMITS.code.digits}}$`));
    expect(await post('/auth/v1/token?grant_type=password', { email, password })).toMatchObject({
      status: 400,
      error: 'email_not_confirmed',
    });
  });

  it('CTA-A7: el código vence a los 15 minutos', async () => {
    const { id, email, code } = await signUp();
    const sentMinutesAgo = (minutes: number) =>
      project.admin.query(
        `update auth.users set confirmation_sent_at = now() - make_interval(mins => $2)
         where id = $1`,
        [id, minutes],
      );
    const verify = () => post('/auth/v1/verify', { type: 'signup', email, token: code });

    await sentMinutesAgo(CODE_MINUTES + 1);
    expect(await verify()).toMatchObject({ status: 403, error: 'otp_expired' });
    await sentMinutesAgo(CODE_MINUTES - 1);
    expect(await verify()).toMatchObject({ status: 200 });
  });

  it('CTA-A17: borrar la cuenta en Auth se lleva todo lo suyo', async () => {
    const id = await createAccount(project, 'Ana Prueba');
    const listing = await createListing(project, { sellerId: id, status: 'sold' });
    const response = await project.request(`/auth/v1/admin/users/${id}`, { method: 'DELETE' });
    expect(response.status).toBe(200);
    const { rows } = await project.admin.query(
      `select (select count(*)::int from app.profiles where id = $1) as profiles,
              (select count(*)::int from app.listings where seller_id = $1) as listings,
              (select count(*)::int from app.listing_contacts where listing_id = $2) as contacts`,
      [id, listing.id],
    );
    expect(rows).toEqual([{ profiles: 0, listings: 0, contacts: 0 }]);
  });
});
