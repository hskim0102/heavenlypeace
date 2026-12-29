import { defineConfig, devices } from '@playwright/test'
import { E2E_ENV, PORT } from './e2e/env'

const external = process.env.E2E_BASE_URL

export default defineConfig({
  testDir: './e2e',
  workers: 1,
  timeout: 180_000,
  expect: { timeout: 30_000 }, // 개발 서버는 화면을 처음 열 때 만든다
  reporter: 'list',
  use: { baseURL: external ?? `http://localhost:${PORT}`, ...devices['Desktop Chrome'], channel: 'chrome', locale: 'ko-KR', timezoneId: 'Asia/Seoul', actionTimeout: 30_000 },
  ...(!external && {
    webServer: { command: `npx tsx e2e/server.ts -p ${PORT}`, url: `http://localhost:${PORT}/robots.txt`, timeout: 120_000, env: E2E_ENV, reuseExistingServer: false },
  }),
})
