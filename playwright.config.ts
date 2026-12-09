import { defineConfig, devices } from '@playwright/test';

const isCI = Boolean(process.env.CI);
const productionBaseURL = process.env.E2E_BASE_URL;
const startPreviewServer = !productionBaseURL;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  workers: isCI ? 1 : undefined,
  reporter: isCI ? 'dot' : 'list',
  use: {
    baseURL: productionBaseURL ?? 'http://127.0.0.1:4173',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    ...devices['Desktop Chrome'],
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  ...(startPreviewServer
    ? {
        webServer: {
          command: 'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',
          env: {
            GITHUB_PAGES: 'true',
          },
          url: 'http://127.0.0.1:4173/heartpost/',
          reuseExistingServer: !isCI,
          timeout: 30_000,
        },
      }
    : {}),
});
