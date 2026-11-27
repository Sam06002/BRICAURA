import { defineConfig } from '@playwright/test';

const origin = 'http://localhost:3047';

export default defineConfig({
  testDir: './tests/browser',
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: origin,
    launchOptions: { executablePath: process.env.BRICAURA_BROWSER_PATH },
    viewport: { width: 390, height: 844 },
  },
  webServer: {
    command: 'npm run dev -- --hostname 127.0.0.1 --port 3047',
    url: origin,
    reuseExistingServer: false,
    timeout: 90_000,
  },
});
