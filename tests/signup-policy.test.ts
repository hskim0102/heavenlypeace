import { afterEach, expect, test, vi } from 'vitest'
import * as admin from '@/lib/admin/service'
import * as auth from '@/lib/auth/service'
import { sessions, users } from '@/lib/db/schema'
import { canSignUp, readSettings } from '@/lib/site/settings'
import { createFirstAdmin } from '@/scripts/first-admin'
import { form, NOW, setup } from './helpers'

const s = setup()
const PASSWORD = 'correct horse battery' // 시험 안에서만 쓰는 값
afterEach(() => vi.unstubAllEnvs())
const save = (values: Record<string, string>) => admin.saveSettings(s.as('admin'), form(values))
const signup = (email = 'new@example.com') =>
  auth.signup(s.as('guest'), form({ name: '홍길동', email, password: PASSWORD, passwordConfirm: PASSWORD, consent: 'on' }), null)
const isOpen = async () => canSignUp((await readSettings(s.db)).privacy)

test.each([
  ['둘 다 없음', {}], ['처리방침만', { privacyHtml: '<p>방침</p>' }], ['동의 문구만', { consentText: '동의' }],
  ['빈칸뿐', { privacyHtml: '<p> </p>', consentText: ' \n ' }],
])('운영에서 %s: 가입을 거부하고 아무것도 저장하지 않는다', async (_name, values) => {
  await save(values as Record<string, string>)
  vi.stubEnv('NODE_ENV', 'production')
  const before = await s.db.select().from(users)
  expect(await isOpen()).toBe(false)
  const { result, session } = await signup()
  expect(result).toMatchObject({ ok: false, message: '가입 신청은 준비 중입니다.', values: { email: 'new@example.com' } })
  expect(session).toBeUndefined()
  expect(await s.db.select().from(users)).toEqual(before)
  expect(await s.db.select().from(sessions)).toEqual([])
})

test('운영에서 둘 다 있으면 받고, 개발에서는 비어도 받는다', async () => {
  expect(await isOpen()).toBe(true)
  expect((await signup('dev@example.com')).result.ok).toBe(true)
  await save({ privacyHtml: '<p>방침</p>', consentText: '동의' })
  vi.stubEnv('NODE_ENV', 'production')
  expect(await isOpen()).toBe(true)
  expect((await signup()).result.ok).toBe(true)
})

test('첫 관리자는 가입이 닫혀 있어도 명령으로 만들고 링크에서 비밀번호를 정한다', async () => {
  vi.stubEnv('NODE_ENV', 'production')
  const make = (email: string) => createFirstAdmin(s.db, { email, name: '시험 관리자' }, 'https://church.example', NOW)
  await expect(make('first@example.com')).rejects.toThrow('이미 있습니다')
  await s.db.update(users).set({ role: 'member' })
  await expect(make('주소아님')).rejects.toThrow('이메일')
  const token = (await make('First@Example.com')).split('/').at(-1)!
  const guest = s.as('guest')
  expect((await auth.resetPassword(guest, form({ token, password: PASSWORD, passwordConfirm: PASSWORD }))).ok).toBe(true)
  expect((await auth.login(guest, form({ email: 'first@example.com', password: PASSWORD, next: '/admin' }), null)).result).toMatchObject({ ok: true, redirectTo: '/admin' })
  await expect(make('second@example.com')).rejects.toThrow('이미 있습니다')
})
