import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    projects: [
      'packages/web',
      {
        test: {
          name: 'node',
          environment: 'node',
          include: ['scripts/**/*.test.ts', 'packages/{shared,api}/src/**/*.test.ts'],
        },
      },
    ],
  },
});
