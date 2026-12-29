import { and, eq, gt, lt } from 'drizzle-orm'
import { LIMITS, type FormResult } from '@/lib/contracts'
import type { Ctx } from '@/lib/context'
import { isUniqueViolation } from '@/lib/db/client'
import { passwordResets, users } from '@/lib/db/schema'
import { checked, Errors, invalid, line, SAVED, SESSION_LOST, text } from '@/lib/form'
import { canSignUp, readSettings } from '@/lib/site/settings'
import { hashPassword, passwordProblem, verifyPassword } from './password'
import { clearBucket, deleteOldAttempts, release, reserve, waitText, type Bucket } from './rate-limit'
import { createSession, deleteExpiredSessions, deleteSessions, type NewSession } from './sessions'
import { sha256 } from './tokens'
import { safeNext } from './next-path'

/** session은 액션이 쿠키로 바꾸고 화면에는 보내지 않는다. */
export type AuthResult = { result: FormResult; session?: NewSession }

const MIN = 60
const normalizeEmail = (value: string) => value.normalize('NFKC').trim().toLowerCase()
const isEmail = (value: string) => value.length <= 254 && /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(value)
const locked = (retryAfterSec: number, what: string): FormResult =>
  ({ ok: false, reason: 'locked', retryAfterSec, message: `${what} ${waitText(retryAfterSec)} 뒤에 다시 시도해 주세요.` })

function checkNewPassword(errors: Errors, password: string, confirm: string, email: string) {
  const problem = passwordProblem(password, email)
  if (problem) errors.add('password', problem)
  else if (password !== confirm) errors.add('passwordConfirm', '두 비밀번호가 다릅니다. 다시 적어 주세요.')
}

function checkName(errors: Errors, name: string) {
  if (!name) errors.add('name', '이름을 적어 주세요.')
  else if (Array.from(name).length > LIMITS.nameMax) errors.add('name', `이름은 ${LIMITS.nameMax}자까지 적을 수 있습니다.`)
}

export async function signup({ db, now }: Ctx, form: FormData, ip: string | null): Promise<AuthResult> {
  const name = line(form, 'name')
  const email = normalizeEmail(text(form, 'email'))
  const password = text(form, 'password')
  const values = { name, email }
  if (!canSignUp((await readSettings(db)).privacy)) return { result: { ok: false, message: '가입 신청은 준비 중입니다.', values } }
  const errors = new Errors()
  checkName(errors, name)
  if (!email) errors.add('email', '이메일을 적어 주세요.')
  else if (!isEmail(email)) errors.add('email', '이메일 주소를 다시 확인해 주세요. 예: name@example.com')
  checkNewPassword(errors, password, text(form, 'passwordConfirm'), email)
  if (!checked(form, 'consent')) errors.add('consent', '가입하려면 개인정보 수집에 동의해 주세요.')
  if (errors.any) return { result: invalid(errors, values) }

  // IP를 모르면 사이트 전체의 가입 수로 제한한다.
  const slot = await reserve(db, [ip ? { key: `signup:${ip}`, limit: 10, windowSec: 60 * MIN } : { key: 'signup:all', limit: 100, windowSec: 60 * MIN }], now)
  if (!slot.ok) return { result: { ...locked(slot.retryAfterSec, '가입 신청이 너무 많습니다.'), values } }

  const passwordHash = await hashPassword(password)
  try {
    const session = await db.transaction(async (tx) => {
      const [user] = await tx.insert(users).values({ name, email, passwordHash, consentedAt: now, createdAt: now }).returning({ id: users.id })
      return createSession(tx, user!.id, now)
    })
    return { result: { ok: true, redirectTo: '/pending' }, session }
  } catch (error) {
    if (!isUniqueViolation(error)) throw error
    errors.add('email', '이 이메일로는 새로 가입할 수 없습니다. 전에 가입하셨다면 로그인해 주세요.')
    return { result: invalid(errors, values) }
  }
}

export async function login({ db, now }: Ctx, form: FormData, ip: string | null): Promise<AuthResult> {
  const email = normalizeEmail(text(form, 'email'))
  const password = text(form, 'password')
  const values = { email }
  const errors = new Errors()
  if (!email) errors.add('email', '이메일을 적어 주세요.')
  if (!password) errors.add('password', '비밀번호를 적어 주세요.')
  if (errors.any) return { result: invalid(errors, values) }

  await deleteOldAttempts(db, now)
  const pairKey = `login:${email}:${ip ?? '-'}`
  const buckets: Bucket[] = [
    { key: pairKey, limit: 5, windowSec: 15 * MIN },
    { key: `login:${email}`, limit: 20, windowSec: 15 * MIN },
    ...(ip ? [{ key: `login-ip:${ip}`, limit: 50, windowSec: 15 * MIN }] : []),
  ]
  const slot = await reserve(db, buckets, now)
  if (!slot.ok) return { result: { ...locked(slot.retryAfterSec, '로그인을 여러 번 실패했습니다.'), values } }

  const [user] = await db.select({ id: users.id, role: users.role, passwordHash: users.passwordHash }).from(users).where(eq(users.email, email))
  const matches = password.length <= LIMITS.passwordMax && await verifyPassword(password, user?.passwordHash)
  if (!user || !matches) return { result: { ok: false, message: '이메일 또는 비밀번호가 맞지 않습니다.', values } }

  await release(db, slot.ids)
  await clearBucket(db, pairKey)
  await deleteExpiredSessions(db, now)
  const session = await createSession(db, user.id, now)
  return { result: { ok: true, redirectTo: user.role === 'pending' ? '/pending' : safeNext(text(form, 'next')) }, session }
}

const usableReset = (token: string, now: Date) => and(eq(passwordResets.tokenHash, sha256(token)), gt(passwordResets.expiresAt, now))

export async function isResetUsable({ db, now }: Ctx, token: string): Promise<boolean> {
  return (await db.select({ userId: passwordResets.userId }).from(passwordResets).where(usableReset(token, now))).length > 0
}

export async function resetPassword({ db, now }: Ctx, form: FormData): Promise<FormResult> {
  const token = text(form, 'token')
  const password = text(form, 'password')
  const expired: FormResult = { ok: false, reason: 'notfound', message: '이 링크는 더 쓸 수 없습니다. 관리자에게 새 링크를 요청해 주세요.' }
  const [target] = await db.select({ userId: users.id, email: users.email }).from(passwordResets)
    .innerJoin(users, eq(users.id, passwordResets.userId)).where(usableReset(token, now))
  if (!target) return expired
  const errors = new Errors()
  checkNewPassword(errors, password, text(form, 'passwordConfirm'), target.email)
  if (errors.any) return invalid(errors)

  const passwordHash = await hashPassword(password)
  return db.transaction(async (tx) => {
    // 지운 사람만 진행한다. 같은 링크를 동시에 두 번 쓸 수 없다.
    const [used] = await tx.delete(passwordResets).where(usableReset(token, now)).returning({ userId: passwordResets.userId })
    if (!used) return expired
    await tx.update(users).set({ passwordHash }).where(eq(users.id, used.userId))
    await deleteSessions(tx, used.userId)
    await clearBucket(tx, `login:${target.email}`)
    await tx.delete(passwordResets).where(lt(passwordResets.expiresAt, now))
    return { ok: true, message: '비밀번호를 바꿨습니다. 새 비밀번호로 로그인해 주세요.', redirectTo: '/login' }
  })
}

export async function updateName({ db, actor }: Ctx, form: FormData): Promise<FormResult> {
  if (!actor) return SESSION_LOST
  const name = line(form, 'name')
  const errors = new Errors()
  checkName(errors, name)
  if (errors.any) return invalid(errors, { name })
  await db.update(users).set({ name }).where(eq(users.id, actor.id))
  return SAVED
}

export async function changePassword({ db, actor, now }: Ctx, form: FormData, currentSession: string): Promise<FormResult> {
  if (!actor) return SESSION_LOST
  const slot = await reserve(db, [{ key: `password:${actor.id}`, limit: 5, windowSec: 15 * MIN }], now)
  if (!slot.ok) return locked(slot.retryAfterSec, '비밀번호를 여러 번 틀렸습니다.')
  const [user] = await db.select({ email: users.email, passwordHash: users.passwordHash }).from(users).where(eq(users.id, actor.id))
  if (!user) return SESSION_LOST
  const errors = new Errors()
  const password = text(form, 'password')
  if (await verifyPassword(text(form, 'currentPassword'), user.passwordHash)) await release(db, slot.ids)
  else errors.add('currentPassword', '지금 쓰는 비밀번호가 맞지 않습니다.')
  checkNewPassword(errors, password, text(form, 'passwordConfirm'), user.email)
  if (errors.any) return invalid(errors)
  const passwordHash = await hashPassword(password)
  await db.transaction(async (tx) => {
    await tx.update(users).set({ passwordHash }).where(eq(users.id, actor.id))
    await deleteSessions(tx, actor.id, currentSession)
    await tx.delete(passwordResets).where(eq(passwordResets.userId, actor.id))
  })
  return { ok: true, message: '비밀번호를 바꿨습니다. 다른 기기에서는 다시 로그인해야 합니다.' }
}
