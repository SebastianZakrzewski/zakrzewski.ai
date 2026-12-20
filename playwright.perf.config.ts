import { defineConfig } from '@playwright/test'

const baseURL = process.env.US25_PERF_BASE_URL ?? 'http://127.0.0.1:3198'
const previewToken = process.env.PREVIEW_ACCESS_TOKEN ?? 'playwright-preview-token'
const postsDir = process.env.CONTENT_POSTS_DIR ?? 'tests/fixtures/us25-perf-posts'

const processEnvWithoutAppEnv = { ...process.env }
delete processEnvWithoutAppEnv.APP_ENV

export default defineConfig({
  testDir: 'tests',
  testMatch: '**/us25-perf.spec.ts',
  workers: 1,
  timeout: 120_000,
  use: {
    baseURL,
    javaScriptEnabled: true,
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
  webServer: {
    command: 'npm run start -- --hostname 127.0.0.1 --port 3198',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    env: {
      ...processEnvWithoutAppEnv,
      SITE_URL: baseURL,
      CONTENT_TODAY: process.env.CONTENT_TODAY ?? '2026-12-20',
      CONTENT_POSTS_DIR: postsDir,
      PREVIEW_ACCESS_TOKEN: previewToken,
      US25_ARTICLE_SLUG: process.env.US25_ARTICLE_SLUG ?? 'publikacja-alfa',
    },
  },
})
