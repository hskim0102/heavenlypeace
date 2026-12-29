// 사용법: npm run admin:create -- 이메일 이름
import { siteUrl } from '../lib/site/url'
import { loadEnv, withDb } from './env'
import { createFirstAdmin } from './first-admin'

loadEnv()
const [email, ...name] = process.argv.slice(2)
if (!email || !name.length) {
  console.error('사용법: npm run admin:create -- 이메일 이름')
  process.exit(1)
}
await withDb(async (db) => {
  const url = await createFirstAdmin(db, { email, name: name.join(' ') }, siteUrl(), new Date())
  console.log(`관리자를 만들었습니다. 24시간 안에 아래 링크를 열어 비밀번호를 정해 주세요. 다시 보이지 않습니다.\n${url}`)
})
