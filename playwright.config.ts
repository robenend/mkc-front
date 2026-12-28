import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end tests run against a running stack (API + web + database with seed data):
 *   npm run db:seed:demo && npm run dev:api & npm run dev:web &
 *   npx playwright install chromium && npm run test:e2e
 */
export default defineConfig({
  testDir: './e2e',
  use: { baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:5173', trace: 'on-first-retry' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
});
