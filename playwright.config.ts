import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:3199'
const previewToken = process.env.PREVIEW_ACCESS_TOKEN ?? 'playwright-preview-token'

const processEnvWithoutAppEnv = { ...process.env }
delete processEnvWithoutAppEnv.APP_ENV

const sharedUse = {
  javaScriptEnabled: false,
  launchOptions: { executablePath: process.env.CHROMIUM_PATH },
} as const

const contentEnv = {
  CONTENT_TODAY: '2026-12-20',
  PREVIEW_ACCESS_TOKEN: previewToken,
}

export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  workers: 1,
  projects: [
    {
      name: 'release',
      testIgnore: [
        '**/us18-*.spec.ts',
        '**/us19-*.spec.ts',
        '**/us20-*.spec.ts',
        '**/us25-perf.spec.ts',
      ],
      use: {
        ...sharedUse,
        baseURL,
      },
      webServer: {
        command: 'npm run start -- --hostname 127.0.0.1 --port 3199',
        url: baseURL,
        reuseExistingServer: false,
        env: {
          ...processEnvWithoutAppEnv,
          ...contentEnv,
          SITE_URL: baseURL,
          CONTENT_POSTS_DIR: 'tests/fixtures/t05-posts',
          TELEMETRY_CAPTURE: '1',
          TELEMETRY_TEST_CAPTURE: '1',
        },
      },
    },
    {
      name: 'us18',
      dependencies: ['release'],
      testMatch: '**/us18-*.spec.ts',
      use: {
        ...sharedUse,
        baseURL: 'http://127.0.0.1:3201',
      },
    },
    {
      name: 'us19',
      dependencies: ['release'],
      testMatch: '**/us19-*.spec.ts',
      use: {
        ...sharedUse,
        javaScriptEnabled: true,
        baseURL: 'http://127.0.0.1:3202',
      },
    },
    {
      name: 'us20',
      dependencies: ['release'],
      testMatch: '**/us20-*.spec.ts',
      use: {
        ...sharedUse,
        baseURL: 'http://127.0.0.1:3203',
      },
    },
  ],
})
