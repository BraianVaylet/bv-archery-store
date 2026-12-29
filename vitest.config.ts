import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    projects: [
      'packages/web',
      {
        test: {
          name: 'node',
          environment: 'node',
          // Cada archivo levanta su propia base: con la máquina ocupada tarda más de 10 segundos.
          hookTimeout: 30_000,
          include: ['scripts/**/*.test.ts', 'packages/{shared,api}/src/**/*.test.ts'],
        },
      },
    ],
  },
});
