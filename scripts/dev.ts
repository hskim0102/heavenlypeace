// 개발 DB → 마이그레이션 → 게시판 → next dev 순서로 켠다.
import { fork, spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import { databaseUrl } from '../lib/db/client'
import { isLocal, loadEnv, withDb } from './env'
import { migrateDb } from './migrate-db'
import { seedBoards } from './seed-boards'

loadEnv()
if (process.env.DATABASE_URL && !isLocal(databaseUrl())) {
  console.error('DATABASE_URL이 이 컴퓨터 밖을 가리킵니다. 운영 DB로 개발 서버를 켜지 않습니다.')
  process.exit(1)
}

const db = fork('scripts/dev-db.ts', { execArgv: ['--import', 'tsx'], stdio: 'inherit' })
await new Promise<void>((resolve) => {
  db.once('message', () => resolve())
  db.once('exit', (code) => process.exit(code ?? 1))
})
await withDb(async (connection) => {
  await migrateDb(connection)
  await seedBoards(connection)
})
if (process.exitCode) {
  db.send('stop')
} else {
  const next = createRequire(import.meta.url).resolve('next/dist/bin/next')
  const app = spawn(process.execPath, [next, 'dev', ...process.argv.slice(2)], { stdio: 'inherit' })
  app.once('exit', (code) => {
    process.exitCode = code ?? 0
    if (db.connected) db.send('stop')
  })
  for (const signal of ['SIGINT', 'SIGTERM'] as const) process.on(signal, () => app.kill(signal))
}
