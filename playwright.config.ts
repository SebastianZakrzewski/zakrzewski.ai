import { defineConfig } from '@playwright/test'
const baseURL = 'http://127.0.0.1:3199'
export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  workers: 1,
  use: {
    baseURL,
    javaScriptEnabled: false,
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
  webServer: {
    command: 'npm run start -- --hostname 127.0.0.1 --port 3199',
    url: baseURL,
    env: {
      ...process.env,
      APP_ENV: 'local',
      SITE_URL: baseURL,
      CONTENT_TODAY: '2026-12-20',
    },
  },
})
