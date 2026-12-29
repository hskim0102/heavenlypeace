/** 화면 시험은 개발 DB와 겹치지 않는 포트와 폴더를 쓴다. */
export const PORT = 3100
export const E2E_ENV = {
  DEV_DB_PORT: '54429',
  DEV_DB_DIR: '.data/e2e/pg',
  FILE_DIR: '.data/e2e/files',
  DATABASE_URL: 'postgres://postgres@127.0.0.1:54429/postgres',
  NEXT_DIST_DIR: '.next-e2e',
  SITE_URL: `http://localhost:${PORT}`,
}
