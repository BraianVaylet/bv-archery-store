import { defineConfig } from 'vitest/config';

/** `pnpm test:supabase`: contra el proyecto de desarrollo, a mano. `pnpm test` no los incluye. */
export default defineConfig({
  test: {
    name: 'supabase',
    environment: 'node',
    include: ['packages/api/src/test/supabase/*.supabase.ts'],
    // Comparten la base, y cada archivo limpia lo que dejó el anterior.
    fileParallelism: false,
    // Cada consulta va y vuelve hasta Virginia.
    testTimeout: 60_000,
    hookTimeout: 60_000,
  },
});
