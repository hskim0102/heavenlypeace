import { eq } from 'drizzle-orm'
import { createResetLink } from '../lib/admin/service'
import { hashPassword } from '../lib/auth/password'
import { newToken } from '../lib/auth/tokens'
import type { Db } from '../lib/db/client'
import { users } from '../lib/db/schema'

/** 관리자가 한 명도 없을 때만 만든다. 비밀번호는 본인이 링크에서 정한다. */
export async function createFirstAdmin(db: Db, input: { email: string; name: string }, siteUrl: string, now: Date): Promise<string> {
  const email = input.email.normalize('NFKC').trim().toLowerCase()
  const name = input.name.replace(/\s+/g, ' ').trim()
  if (!/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(email)) throw new Error('이메일 주소를 다시 확인해 주세요.')
  if (!name || Array.from(name).length > 40) throw new Error('이름은 1자에서 40자까지 적어 주세요.')
  const passwordHash = await hashPassword(newToken()) // 아무도 모르는 값
  return db.transaction(async (tx) => {
    if ((await tx.select({ id: users.id }).from(users).where(eq(users.role, 'admin')).limit(1)).length) throw new Error('관리자가 이미 있습니다. 관리자 화면에서 지정해 주세요.')
    if ((await tx.select({ id: users.id }).from(users).where(eq(users.email, email))).length) throw new Error('이미 가입한 이메일입니다. npm run admin:promote를 써 주세요.')
    const [user] = await tx.insert(users).values({ email, name, passwordHash, role: 'admin', consentedAt: now, approvedAt: now, createdAt: now }).returning({ id: users.id })
    const link = await createResetLink({ db: tx, actor: { id: user!.id, role: 'admin' }, now }, user!.id, siteUrl)
    if (!link.ok) throw new Error('링크를 만들지 못했습니다.')
    return link.url
  })
}
