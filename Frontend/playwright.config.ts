import { defineConfig, devices } from '@playwright/test'

const backend = 'C:/University/Semester 7/Secure Application Programming/Project/Code/Backend'

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  workers: 1,
  timeout: 30_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: 'http://127.0.0.1:4174',
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: [
    {
      command: 'venv\\Scripts\\fastapi.exe run --host 127.0.0.1 --port 8000',
      cwd: backend,
      url: 'http://127.0.0.1:8000/',
      reuseExistingServer: true,
      timeout: 30_000,
    },
    {
      command: 'npm run build && npm run preview -- --host 127.0.0.1 --port 4174',
      url: 'http://127.0.0.1:4174',
      reuseExistingServer: true,
      timeout: 180_000,
    },
  ],
})
