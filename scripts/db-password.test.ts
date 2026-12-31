import { describe, expect, it } from 'vitest';
import { apiAddress, projectOf, scramVerifier } from './db-password.ts';

/** Lo que guardó Postgres al ponerle «una-de-prueba» en texto a un rol. */
const BY_POSTGRES =
  'SCRAM-SHA-256$4096:iYNe7MSahXyzKbaN2t6QXQ==$G2zsvvha4b050oedkfY0FiuQktw9XZ48YLE1+Me4VrA=:zBPRZkI/vxowhIX3gb13X7Wdwb3r2/c/iJ3LiFS5yP0=';

describe('scramVerifier', () => {
  it('INF-4: da lo mismo que calcula Postgres con la contraseña en texto', () => {
    const salt = Buffer.from('iYNe7MSahXyzKbaN2t6QXQ==', 'base64');
    expect(scramVerifier('una-de-prueba', salt)).toBe(BY_POSTGRES);
  });

  it('INF-4: la contraseña no viaja, y la sal cambia cada vez', () => {
    expect(scramVerifier('una-de-prueba')).not.toContain('una-de-prueba');
    expect(scramVerifier('una-de-prueba')).not.toBe(scramVerifier('una-de-prueba'));
  });
});

describe('apiAddress', () => {
  const POOLER = 'aws-1-us-east-1.pooler.supabase.com';

  it('INF-4: cambia el usuario por app_api y pone la contraseña nueva', () => {
    const shown = `postgresql://postgres.abc123:[YOUR-PASSWORD]@${POOLER}:6543/postgres`;
    expect(apiAddress(shown, 'nueva')).toBe(
      `postgresql://app_api.abc123:nueva@${POOLER}:6543/postgres`,
    );
  });

  it('saca los parámetros: la API no arranca con ellos', () => {
    const shown = `  postgres://postgres.abc123@${POOLER}:6543/postgres?pgbouncer=true `;
    expect(apiAddress(shown, 'nueva')).toBe(
      `postgresql://app_api.abc123:nueva@${POOLER}:6543/postgres`,
    );
  });

  it('dice de qué proyecto es, para no pegar el SQL en el otro', () => {
    expect(projectOf(`postgresql://postgres.abc123@${POOLER}:6543/postgres`)).toBe('abc123');
  });

  it.each([
    ['vacía', ''],
    ['modo sesión', `postgresql://postgres.abc123@${POOLER}:5432/postgres`],
    ['conexión directa', 'postgresql://postgres@db.abc123.supabase.co:6543/postgres'],
    ['otro servidor', 'postgresql://postgres.abc123@pooler.supabase.com.otro.test:6543/postgres'],
    ['sin proyecto', `postgresql://postgres@${POOLER}:6543/postgres`],
  ])('rechaza una que no es la del Transaction pooler: %s', (_, shown) => {
    expect(apiAddress(shown, 'nueva')).toBeNull();
  });
});
