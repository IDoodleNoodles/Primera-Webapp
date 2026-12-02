import { defineConfig, devices } from '@playwright/test'
import dotenv from 'dotenv'

dotenv.config({ path: '.env.test' })

export default defineConfig({
  testDir: './tests/web',
  fullyParallel: false,
  workers: 1,
  retries: 1,
  timeout: 30_000,
  expect: { timeout: 5_000 },
  reporter: [['list'], ['html', { outputFolder: 'std-evidence-web/logs/playwright-report', open: 'never' }]],
  use: {
    baseURL: process.env.PORTAL_URL ?? 'http://127.0.0.1:5173',
    screenshot: 'off',
    trace: 'retain-on-failure',
    video: 'retain-on-failure',
    viewport: { width: 1440, height: 900 },
    ...devices[process.env.BROWSER === 'firefox' ? 'Desktop Firefox' : 'Desktop Chrome'],
  },
  webServer: process.env.START_PORTAL === 'true'
    ? { command: 'npx vite --host 127.0.0.1 --mode emulator', url: process.env.PORTAL_URL ?? 'http://127.0.0.1:5173', reuseExistingServer: true }
    : undefined,
})
