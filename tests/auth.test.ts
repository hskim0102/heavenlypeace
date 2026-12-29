import { eq, sql } from 'drizzle-orm'
import { describe, expect, test } from 'vitest'
import * as admin from '@/lib/admin/service'
import { hashPassword, passwordProblem, verifyPassword } from '@/lib/auth/password'
import * as auth from '@/lib/auth/service'
import { findSession } from '@/lib/auth/sessions'
import * as board from '@/lib/boards/service'
import type { Ctx } from '@/lib/context'
import { loginAttempts, passwordResets, sessions, users } from '@/lib/db/schema'
import { addPost, form, NOW, setup } from './helpers'

const s = setup()
const PASSWORD = 'correct horse battery' // 시험 안에서만 쓰는 값
const guest = (minutes = 0): Ctx => ({ db: s.db, actor: null, now: new Date(NOW.getTime() + minutes * 60_000) })
const EMAIL = 'someone@example.com'
const signupForm = (values: Record<string, string> = {}) =>
  form({ name: '홍길동', email: EMAIL, password: PASSWORD, passwordConfirm: PASSWORD, consent: 'on', ...values })
const signup = (values?: Record<string, string>, ip: string | null = '192.0.2.1') => auth.signup(guest(), signupForm(values), ip)
const login = (password = PASSWORD, { minutes = 0, ip = '192.0.2.1' as string | null, email = EMAIL, next = '' } = {}) =>
  auth.login(guest(minutes), form({ email, password, next }), ip)
const userOf = async (email = EMAIL) => (await s.db.select().from(users).where(eq(users.email, email)))[0]!

test('비밀번호 해시', async () => {
  const hash = await hashPassword(PASSWORD)
  expect(hash).not.toContain(PASSWORD)
  expect(await hashPassword(PASSWORD)).not.toBe(hash)
  expect(await verifyPassword(PASSWORD, hash)).toBe(true)
  expect(await verifyPassword(`${PASSWORD}x`, hash)).toBe(false)
  expect(await verifyPassword(PASSWORD, undefined)).toBe(false)
  expect(passwordProblem('1234567', EMAIL)).toBeTruthy()
  expect(passwordProblem(PASSWORD, EMAIL)).toBeFalsy()
})

describe('가입', () => {
  test('대기자로 시작하고 세션은 해시로만 저장한다', async () => {
    const { result, session } = await signup({ email: ' Someone@Example.com ', role: 'admin' })
    expect(result).toEqual({ ok: true, redirectTo: '/pending' })
    expect(await userOf()).toMatchObject({ role: 'pending', approvedAt: null })
    expect(JSON.stringify(await s.db.select().from(sessions))).not.toContain(session!.token)
    expect(await findSession(s.db, session!.token, NOW)).toMatchObject({ email: EMAIL, role: 'pending' })
  })
  test.each([['name', ''], ['email', '주소아님'], ['password', '짧다'], ['passwordConfirm', '다른 비밀번호'], ['consent', '']])('입력 오류 %s', async (field, value) => {
    const { result, session } = await signup({ [field]: value })
    expect(result.fieldErrors).toHaveProperty(field)
    expect(session).toBeUndefined()
    expect(JSON.stringify(result)).not.toContain(PASSWORD)
    expect(await userOf()).toBeUndefined()
  })
  test('같은 이메일은 대소문자가 달라도 한 번만', async () => {
    await signup()
    const { result, session } = await signup({ email: EMAIL.toUpperCase() })
    expect(result.fieldErrors).toHaveProperty('email')
    expect(session).toBeUndefined()
  })
})

describe('로그인', () => {
  test('역할에 맞는 곳으로 보내고, 밖으로는 보내지 않는다', async () => {
    await signup()
    expect((await login(PASSWORD, { next: '/board/story' })).result.redirectTo).toBe('/pending')
    await admin.approveMember(s.as('admin'), form({ userId: (await userOf()).id }))
    expect((await login(PASSWORD, { next: '/board/story' })).result.redirectTo).toBe('/board/story')
    for (const next of ['//evil.example', 'https://evil.example', '/\\evil.example']) expect((await login(PASSWORD, { next })).result.redirectTo).toBe('/nanum')
  })
  test('없는 이메일과 틀린 비밀번호에 똑같이 답한다', async () => {
    await signup()
    const wrong = await login('틀린 비밀번호')
    const missing = await login('틀린 비밀번호', { email: 'nobody@example.com' })
    expect(wrong.session).toBeUndefined()
    expect({ ...wrong.result, values: null }).toEqual({ ...missing.result, values: null })
  })
  test('다섯 번 틀리면 맞는 비밀번호도 15분 막고, 다른 곳의 주인은 막지 않는다', async () => {
    await signup()
    for (let n = 0; n < 5; n++) expect((await login('틀림', { minutes: n })).result.reason).toBeUndefined()
    const blocked = await login(PASSWORD, { minutes: 5 })
    expect(blocked.result).toMatchObject({ ok: false, reason: 'locked', retryAfterSec: 600 })
    expect(blocked.session).toBeUndefined()
    expect((await login(PASSWORD, { minutes: 5, ip: '192.0.2.99' })).result.ok).toBe(true)
    expect((await login(PASSWORD, { minutes: 16 })).result.ok).toBe(true)
  })
  test('IP를 바꿔도 한 계정에 20번까지만', async () => {
    await signup()
    for (let n = 0; n < 20; n++) expect((await login('틀림', { ip: `192.0.2.${n + 10}` })).result.reason).toBeUndefined()
    expect((await login(PASSWORD, { ip: '192.0.2.200' })).result.reason).toBe('locked')
  })
  test('동시에 보내도 한도를 넘지 못하고, 기록에 이메일과 IP가 없다', async () => {
    await signup()
    const results = await Promise.all(Array.from({ length: 12 }, () => login('틀림')))
    expect(results.filter(({ result }) => result.reason !== 'locked').length).toBeLessThanOrEqual(5)
    const rows = JSON.stringify(await s.db.select().from(loginAttempts))
    expect(rows).not.toContain(EMAIL)
    expect(rows).not.toContain('192.0.2')
  })
})

describe('세션', () => {
  test('역할 변경은 다음 요청부터 적용된다', async () => {
    const { session } = await signup()
    const { id } = await userOf()
    const post = String(await addPost(s.db, 'story', s.people.member))
    const read = async () => {
      const user = await findSession(s.db, session!.token, NOW)
      return (await board.getPost({ db: s.db, now: NOW, actor: user && { id: user.id, role: user.role } }, 'story', post)).access
    }
    expect(await read()).toBe('pending')
    await admin.approveMember(s.as('admin'), form({ userId: id }))
    expect(await read()).toBe('ok')
    await admin.changeRole(s.as('admin'), form({ userId: id, role: 'pending' }))
    expect(await read()).toBe('pending')
    await admin.deleteMember(s.as('admin'), form({ userId: id }))
    expect(await read()).toBe('login')
  })
  test('30일 쓰지 않거나 90일이 지나면 끝난다', async () => {
    const { session } = await signup()
    const at = (days: number) => findSession(s.db, session!.token, new Date(NOW.getTime() + days * 86_400_000))
    expect(await at(29)).not.toBeNull() // 여기서 마지막 사용 시각이 갱신된다
    expect(await at(58)).not.toBeNull()
    expect(await at(87)).not.toBeNull()
    expect(await at(90)).toBeNull()
    const second = await login()
    expect(await findSession(s.db, second.session!.token, new Date(NOW.getTime() + 30 * 86_400_000))).toBeNull()
    expect(await findSession(s.db, 'x', NOW)).toBeNull()
  })
})

describe('비밀번호 재설정', () => {
  const NEXT = 'another long password'
  const link = async (minutes = 0) => {
    const result = await admin.createResetLink(s.as('admin', guest(minutes).now), (await userOf()).id, 'https://church.example')
    if (!result.ok) throw new Error()
    expect(result.url).toMatch(/^https:\/\/church\.example\/reset\//)
    return decodeURIComponent(result.url.split('/').at(-1)!)
  }
  const reset = (token: string, minutes = 0) => auth.resetPassword(guest(minutes), form({ token, password: NEXT, passwordConfirm: NEXT }))

  test('한 번만 쓰고, 다른 기기를 모두 로그아웃한다', async () => {
    const { session } = await signup()
    const token = await link()
    expect(JSON.stringify(await s.db.select().from(passwordResets))).not.toContain(token)
    expect(await auth.isResetUsable(guest(), token)).toBe(true)
    const results = await Promise.all([reset(token), reset(token)])
    expect(results.map((result) => result.ok).sort()).toEqual([false, true])
    expect((await reset(token)).ok).toBe(false)
    expect(await findSession(s.db, session!.token, NOW)).toBeNull()
    expect((await login()).result.ok).toBe(false)
    expect((await login(NEXT)).result.ok).toBe(true)
  })
  test('새 링크를 만들면 이전 링크는 못 쓰고, 기한이 지나면 못 쓴다', async () => {
    await signup()
    const old = await link()
    const token = await link(1)
    expect((await reset(old, 2)).ok).toBe(false)
    const [row] = await s.db.select().from(passwordResets)
    expect(await auth.isResetUsable({ db: s.db, actor: null, now: row!.expiresAt }, token)).toBe(false)
    expect((await auth.resetPassword({ db: s.db, actor: null, now: row!.expiresAt }, form({ token, password: NEXT, passwordConfirm: NEXT }))).ok).toBe(false)
    expect((await login()).result.ok).toBe(true)
  })
})

test('비밀번호 바꾸기는 지금 비밀번호가 필요하고, 이 기기만 남긴다', async () => {
  const here = (await signup()).session!
  const there = (await login()).session!
  const { sessionHash, id } = (await findSession(s.db, here.token, NOW))!
  const ctx: Ctx = { ...guest(), actor: { id, role: 'pending' } }
  const change = (currentPassword: string) => auth.changePassword(ctx, form({ currentPassword, password: 'brand new password', passwordConfirm: 'brand new password' }), sessionHash)
  expect((await change('틀림')).fieldErrors).toHaveProperty('currentPassword')
  expect((await change(PASSWORD)).ok).toBe(true)
  expect(await findSession(s.db, here.token, NOW)).not.toBeNull()
  expect(await findSession(s.db, there.token, NOW)).toBeNull()
  for (let n = 0; n < 5; n++) await change('틀림')
  expect((await change('brand new password')).reason).toBe('locked')
  expect(await s.db.execute(sql`select 1 from users where password_hash = 'brand new password'`)).toMatchObject({ rows: [] })
})
