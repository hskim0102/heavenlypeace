import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    alias: {
      '@': import.meta.dirname,
      // Next.js 밖에서 부르면 오류를 내는 표시용 모듈이다.
      'server-only': `${import.meta.dirname}/tests/empty.ts`,
    },
  },
  test: { include: ['tests/**/*.test.ts'], testTimeout: 30_000, hookTimeout: 60_000 },
})
