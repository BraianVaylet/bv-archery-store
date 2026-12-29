import { describe, expect, it } from 'vitest';
import { createLogger } from './logger.ts';

const TOKEN = 'q83vEjRWeJASNFZ4kBI0VniQEjRWeJASNFZ4kBI0Vng';

function logged(data: object, message = 'algo') {
  const lines: string[] = [];
  createLogger('info', (line) => lines.push(line)).info(data, message);
  return lines.join('');
}

describe('los logs tachan datos sensibles, estén donde estén', () => {
  it.each([
    ['un correo', 'persona.prueba+x@ejemplo.test'],
    ['un celular', '+5492910000001'],
    ['un celular en un link de WhatsApp', 'wa.me/5492910000001'],
    ['un valor de sesión', TOKEN],
    ['un link de calificación', `/calificar/3f0b8a52-6d0c-4c1e-9b1f-0c7f5a2e1d01.${TOKEN}`],
    ['una clave de Supabase', 'sb_secret_abcDEF123_x'],
    ['un token de Supabase', 'eyJhbGciOi.eyJzdWIi.c2lnbmF0dXJl'],
    ['una contraseña de la base', 'postgresql://app_api:cl4ve-real@servidor.test:6543/postgres'],
  ])('%s', (_, secret) => {
    const value = secret.replace(/^.*(?:wa\.me\/|\d\.|app_api:)/, '').replace(/@servidor.*/, '');
    const nested = logged({ a: { b: [`valor: ${secret}.`] } });
    const inMessage = logged({}, `falló con ${secret}`);
    const error = new Error(`falló con ${secret}`);
    const inError = logged({ err: error });
    for (const line of [nested, inMessage, inError]) {
      expect(line).not.toContain(value);
      expect(() => JSON.parse(line)).not.toThrow();
    }
  });

  it('un dato pegado a un salto de línea no rompe la línea', () => {
    const entry = JSON.parse(logged({ texto: 'uno\npersona@ejemplo.test\u001fotra@ejemplo.test' }));
    expect(entry.texto).toBe('uno\n[correo]\u001f[correo]');
  });

  it('de un error de Postgres no sale el detalle, que trae los valores de la fila', () => {
    const err = Object.assign(new Error('duplicate key value'), {
      code: '23505',
      detail: 'Key (display_name)=(Nombre Privado) already exists.',
    });
    const line = logged({ err });
    expect(line).not.toContain('Nombre Privado');
    expect(JSON.parse(line).err).toMatchObject({ code: '23505', message: 'duplicate key value' });
  });

  it('lo demás queda igual', () => {
    const line = JSON.parse(logged({ route: '/api/listings/:shortId', status: 200, ms: 12 }));
    expect(line).toMatchObject({
      route: '/api/listings/:shortId',
      status: 200,
      ms: 12,
      msg: 'algo',
    });
  });
});
