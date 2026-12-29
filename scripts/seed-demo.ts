// 화면 확인용 예시. 이 컴퓨터의 개발 DB에서만 실행된다. 계정 비밀번호는 실행할 때 난수로 만든다.
import { randomBytes } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import { inArray, like } from 'drizzle-orm'
import { hashPassword } from '../lib/auth/password'
import { sanitize } from '../lib/content/sanitize'
import { toText } from '../lib/content/text'
import { databaseUrl } from '../lib/db/client'
import { boards, comments, events, posts, users } from '../lib/db/schema'
import { addDays, kstDate, kstYear } from '../lib/time'
import { isLocal, loadEnv, withDb } from './env'
import { seedBoards } from './seed-boards'

loadEnv()
if (process.env.NODE_ENV === 'production' || !isLocal(databaseUrl())) {
  console.error('예시 글은 이 컴퓨터의 개발 DB에만 넣을 수 있습니다.')
  process.exit(1)
}

const PEOPLE = [
  { name: '예시 관리자', email: 'admin@example.com', role: 'admin' },
  { name: '예시 편집자', email: 'editor@example.com', role: 'editor' },
  { name: '예시 교인', email: 'member@example.com', role: 'member' },
  { name: '예시 대기자', email: 'pending@example.com', role: 'pending' },
] as const
const long = '<p>[예시] 화면을 확인하려고 만든 글입니다. 실제 내용이 아닙니다.</p>'
  + '<h2>작은 제목</h2><p>긴 글이 어떻게 보이는지 살펴보기 위한 문단입니다. <strong>굵은 글자</strong>와 <a href="https://example.com">링크</a>를 넣었습니다.</p>'
  + '<blockquote><p>인용한 문장은 이렇게 보입니다.</p></blockquote><ul><li><p>첫째 항목</p></li><li><p>둘째 항목</p></li></ul>'
const short = '<p>[예시] 화면을 확인하려고 만든 글입니다.</p><p>실제 내용이 아닙니다.</p>'
const poem = '<p>[예시] 첫째 줄</p><p>둘째 줄은 조금 길게</p><p>셋째 줄</p><p></p><p>둘째 연 첫째 줄</p><p>둘째 연 마지막 줄</p>'

await withDb(async (db) => {
  await seedBoards(db)
  const now = new Date()
  const accounts = await Promise.all(PEOPLE.map(async (person) => {
    const password = randomBytes(12).toString('base64url')
    return { ...person, password, passwordHash: await hashPassword(password) }
  }))
  await db.transaction(async (tx) => {
    // 다시 실행하면 예시만 지우고 새로 만든다.
    await tx.delete(posts).where(like(posts.title, '[예시]%'))
    await tx.delete(events).where(like(events.title, '[예시]%'))
    await tx.delete(users).where(inArray(users.email, PEOPLE.map((person) => person.email)))
    const people = await tx.insert(users).values(accounts.map(({ name, email, role, passwordHash }) => ({
      name, email, role, passwordHash, consentedAt: now, ...(role !== 'pending' && { approvedAt: now }),
    }))).returning({ id: users.id, role: users.role })
    const idOf = (role: string) => people.find((person) => person.role === role)!.id

    const all = await tx.select().from(boards)
    let hours = 0
    for (const board of all) {
      const amount = board.slug === 'story' ? 25 : board.layout === 'album' ? 1 : 3
      const author = idOf(board.writeAccess)
      for (let n = amount; n >= 1; n--) {
        hours += 3
        const bodyHtml = sanitize(board.slug === 'poem' ? poem : n === 1 ? long : short)
        const [post] = await tx.insert(posts).values({
          boardId: board.id, authorId: author, submissionKey: crypto.randomUUID(), title: `[예시] ${board.name} 글 ${n}`, bodyHtml, bodyText: toText(bodyHtml),
          prefix: n === 1 ? board.prefixes[0] ?? null : null, year: board.layout === 'yearly' ? kstYear(now) - (n - 1) : null,
          youtubeId: board.layout === 'album' ? 'AAAAAAAAAAA' : null, isPinned: board.slug === 'story' && n === 1,
          createdAt: new Date(now.getTime() - (240 - hours) * 3_600_000), viewCount: n,
        }).returning({ id: posts.id })
        if (board.commentsEnabled && n === 1) {
          await tx.insert(comments).values({ postId: post!.id, authorId: idOf('member'), body: '[예시] 댓글입니다.' })
        }
      }
    }
    const today = kstDate(now)
    await tx.insert(events).values([
      { title: '[예시] 공개 일정', startDate: addDays(today, 3), endDate: addDays(today, 3), startTime: '11:00', endTime: '12:00', place: '[예시] 장소', visibility: 'public' },
      { title: '[예시] 여러 날 공개 일정', startDate: addDays(today, 10), endDate: addDays(today, 12), description: '[예시] 설명입니다.', visibility: 'public' },
      { title: '[예시] 교인 일정', startDate: addDays(today, 1), endDate: addDays(today, 1), startTime: '19:30', visibility: 'member' },
    ])
  })
  mkdirSync('.data', { recursive: true })
  writeFileSync('.data/demo-accounts.txt', accounts.map((a) => `${a.role}\t${a.email}\t${a.password}`).join('\n') + '\n', { mode: 0o600 })
  console.log('예시 글과 계정을 만들었습니다. 계정은 .data/demo-accounts.txt 에 있습니다.')
})
