import { defineConfig, devices } from '@playwright/test';

const chrome = process.env.CHROME_PATH || '/usr/bin/google-chrome';
// E2E_BASE_URL tests an already-running server (e.g. a sub-path deployment); otherwise build + preview.
const external = process.env.E2E_BASE_URL;

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: external || 'http://localhost:4173/',
    trace: 'retain-on-failure',
    launchOptions: {
      executablePath: chrome,
      // Fake camera so the capture flow can run headless.
      args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
    },
  },
  projects: [
    { name: 'mobile-chrome', use: { ...devices['Pixel 7'], launchOptions: { executablePath: chrome, args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] } } },
    { name: 'desktop-chrome', use: { ...devices['Desktop Chrome'], launchOptions: { executablePath: chrome, args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] } } },
  ],
  webServer: external
    ? undefined
    : {
    command: 'npm run build && npx vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: true,
    timeout: 180_000,
  },
});
