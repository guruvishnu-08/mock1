import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  retries: 1,
  workers: 1,
  timeout: 45_000,
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: [
    {
      command: 'npm run dev --workspace=@expirea/server',
      url: 'http://localhost:4000/api/health',
      reuseExistingServer: !process.env.CI,
      env: {
        USE_MEMORY_DB: 'true',
        NODE_ENV: 'development',
        SEED_ADMIN_EMAIL: 'admin@expirea.local',
        SEED_ADMIN_PASSWORD: 'AdminPassword123!',
      },
      timeout: 60_000,
    },
    {
      command: 'npm run dev --workspace=@expirea/client',
      url: 'http://localhost:5173',
      reuseExistingServer: !process.env.CI,
      timeout: 30_000,
    },
  ],
});
