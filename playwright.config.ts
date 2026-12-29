import { defineConfig, devices } from '@playwright/test';

const CI = Boolean(process.env.CI);

/** Contra `pnpm dev`, que también sirve la galería. La API se reemplaza en cada test. */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: CI,
  reporter: CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL: 'http://localhost:5173',
    locale: 'es-AR',
    timezoneId: 'America/Argentina/Buenos_Aires',
    // Los estilos se miden terminados, no a mitad de una transición.
    contextOptions: { reducedMotion: 'reduce' },
  },
  projects: [
    { name: 'celular', use: devices['Pixel 7'] },
    { name: 'escritorio', use: devices['Desktop Chrome'] },
  ],
  webServer: {
    command: 'pnpm --filter @bas/web dev',
    url: 'http://localhost:5173',
    reuseExistingServer: !CI,
  },
});
