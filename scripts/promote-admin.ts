// 사용법: npm run admin:promote -- 이메일
import { eq } from 'drizzle-orm'
import { users } from '../lib/db/schema'
import { loadEnv, withDb } from './env'

loadEnv()
const email = process.argv[2]?.trim().toLowerCase()
if (!email) {
  console.error('사용법: npm run admin:promote -- 이메일')
  process.exit(1)
}
await withDb(async (db) => {
  const updated = await db.update(users).set({ role: 'admin', approvedAt: new Date() }).where(eq(users.email, email)).returning({ id: users.id })
  if (updated.length === 0) throw new Error('이 이메일로 가입한 사람이 없습니다. 사이트에서 먼저 가입해 주세요.')
  console.log('관리자로 지정했습니다. 화면을 새로고침하면 적용됩니다.')
})
