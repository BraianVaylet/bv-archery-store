import { describe, expect, it } from 'vitest';
import { checkLayers } from './layers.ts';

const check = (path: string, ...imports: string[]) =>
  checkLayers([{ path, source: imports.map((name) => `import '${name}';`).join('\n') }]);

describe('capas: lo permitido', () => {
  it.each([
    ['packages/web/src/pages/Home.tsx', 'react'],
    ['packages/web/src/pages/Home.tsx', '@bas/shared'],
    ['packages/web/src/pages/Home.tsx', '../components/Button.tsx'],
    ['packages/shared/src/schemas/listing.ts', 'zod'],
    ['packages/shared/src/schemas/listing.ts', '../limits.ts'],
    ['packages/api/src/server.ts', './infra/storage.ts'],
    ['packages/api/src/server.ts', 'node:process'],
    ['packages/api/src/routes/listings.ts', 'hono'],
    ['packages/api/src/routes/listings.ts', '../services/listings.ts'],
    ['packages/api/src/routes/listings.ts', '../middleware/session.ts'],
    ['packages/api/src/services/listings.ts', '../repositories/listings.ts'],
    ['packages/api/src/services/listings.ts', '../infra/storage.ts'],
    ['packages/api/src/repositories/listings.ts', 'pg'],
    ['packages/api/src/repositories/listings.ts', '@bas/shared'],
    ['packages/api/src/infra/storage.ts', '@supabase/supabase-js'],
    ['packages/api/src/jobs/heartbeat.ts', '../services/heartbeat.ts'],
  ])('%s puede importar %s', (path, name) => {
    expect(check(path, name)).toEqual([]);
  });

  it('los tests y sus ayudas quedan afuera', () => {
    expect(check('packages/api/src/routes/listings.test.ts', 'pg')).toEqual([]);
    expect(check('packages/api/src/test/db.ts', 'pg')).toEqual([]);
  });
});

describe('capas: lo prohibido', () => {
  it.each([
    ['el navegador no conoce Supabase', 'packages/web/src/api/client.ts', '@supabase/supabase-js'],
    ['el navegador no toca la base', 'packages/web/src/api/client.ts', 'pg'],
    ['el navegador no usa Node', 'packages/web/src/api/client.ts', 'node:fs'],
    ['el navegador no importa la API', 'packages/web/src/api/client.ts', '@bas/api'],
    [
      'tampoco con una ruta relativa',
      'packages/web/src/api/client.ts',
      '../../../api/src/services/listings.ts',
    ],
    ['la API no importa la web', 'packages/api/src/pages/listing.ts', '../../../web/src/main.tsx'],
    ['shared no hace I/O', 'packages/shared/src/money.ts', 'node:fs'],
    ['shared no depende de librerías', 'packages/shared/src/money.ts', 'hono'],
    ['shared no conoce a nadie', 'packages/shared/src/money.ts', '../../api/src/app.ts'],
    ['una ruta no ve SQL', 'packages/api/src/routes/listings.ts', '../repositories/listings.ts'],
    ['una ruta no usa infra', 'packages/api/src/routes/listings.ts', '../infra/storage.ts'],
    ['un servicio no ve HTTP', 'packages/api/src/services/listings.ts', 'hono/cookie'],
    ['un servicio no escribe SQL', 'packages/api/src/services/listings.ts', 'pg'],
    ['Supabase solo en infra', 'packages/api/src/services/auth.ts', '@supabase/supabase-js'],
    ['un repositorio no sube', 'packages/api/src/repositories/a.ts', '../services/a.ts'],
    ['un repositorio no usa infra', 'packages/api/src/repositories/a.ts', '../infra/clock.ts'],
    ['sharp solo en infra', 'packages/api/src/services/photos.ts', 'sharp'],
  ])('%s', (_name, path, imported) => {
    const violations = check(path, imported);
    expect(violations).toHaveLength(1);
    expect(violations[0]).toMatchObject({ path, imported, line: 1 });
  });

  it('una carpeta sin regla se rechaza: denegar por defecto', () => {
    const violations = check('packages/api/src/utils/db.ts', '@bas/shared');
    expect(violations).toHaveLength(1);
    expect(violations[0]?.reason).toContain('utils');
  });
});

describe('capas: formas de importar', () => {
  const path = 'packages/web/src/x.ts';

  it.each([
    ["import { a } from 'pg';", 1],
    ["import type { A } from 'pg';", 1],
    ["import {\n  a,\n  b,\n} from 'pg';", 4],
    ["export { a } from 'pg';", 1],
    ["export * from 'pg';", 1],
    ["const a = await import('pg');", 1],
    ['const a = await import(\n  "pg"\n);', 2],
    ["const a = require('pg');", 1],
  ])('detecta %j', (source, line) => {
    expect(checkLayers([{ path, source }])).toEqual([
      expect.objectContaining({ imported: 'pg', line }),
    ]);
  });

  it('rechaza un import dinámico que no se puede leer', () => {
    const violations = checkLayers([{ path, source: 'await import(name);' }]);
    expect(violations).toHaveLength(1);
  });

  it('un comentario adelante no esconde el import', () => {
    const source = "/** @ts-ignore */ import 'pg';";
    expect(checkLayers([{ path, source }])).toHaveLength(1);
  });

  it('ignora un bloque de comentario y conserva el número de línea', () => {
    const source = "\n\n/*\n * import 'sharp';\n */\nimport 'pg';";
    expect(checkLayers([{ path, source }])).toEqual([
      expect.objectContaining({ imported: 'pg', line: 6 }),
    ]);
  });

  it('ignora los comentarios de línea', () => {
    expect(checkLayers([{ path, source: "// import 'pg';\n * import 'pg';" }])).toEqual([]);
  });
});
