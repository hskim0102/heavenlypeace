import { expect, test } from 'vitest'
import * as admin from '@/lib/admin/service'
import { siteSettings } from '@/lib/db/schema'
import * as site from '@/lib/site/service'
import { nextWeekday } from '@/lib/time'
import { form, NOW, setup } from './helpers'

const s = setup()
const row = { name: '수요예배', time: '오후 7시', place: '', isPrimary: true }
const save = async (...items: object[]) => (await admin.saveSettings(s.as('admin'), form({ worship: JSON.stringify(items) }))).result
const home = (now = NOW) => site.getHome(s.as('guest', now))

test('요일이 가장 먼저 오는 날, 한국 시간으로 오늘 포함', () => {
  // NOW는 한국 시간 2026-12-29 화요일
  expect([0, 1, 2, 3, 4, 5, 6].map((day) => nextWeekday(NOW, day)))
    .toEqual(['2027-01-03', '2027-01-04', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02'])
  expect(nextWeekday(new Date('2026-12-29T14:59:59Z'), 2)).toBe('2026-12-29')
  expect(nextWeekday(new Date('2026-12-29T15:00:00Z'), 2)).toBe('2027-01-05')
})

test('대표 예배의 요일로 날짜를 계산한다', async () => {
  expect((await save({ ...row, weekday: 3 }, { ...row, name: '주일예배', isPrimary: false, weekday: 0 })).ok).toBe(true)
  expect(await home()).toMatchObject({ primaryWorshipDate: '2026-12-30', primaryWorship: { name: '수요예배', weekday: 3 }, otherWorship: [{ weekday: 0 }] })
  expect((await admin.getAdminSettings(s.as('admin')))).toMatchObject({ data: { worship: [{ weekday: 3 }, { weekday: 0 }] } })
})

test('일요일(0)을 요일 없음으로 착각하지 않는다', async () => {
  await save({ ...row, weekday: 0 })
  expect((await home()).primaryWorshipDate).toBe('2027-01-03')
})

test('전에 저장한 자료에 요일이 없으면 추측하지 않는다', async () => {
  await s.db.insert(siteSettings).values({ key: 'worship', value: { items: [{ ...row, time: '수요일 오후 7시' }] } })
  const data = await home()
  expect(data.primaryWorship).toEqual({ ...row, time: '수요일 오후 7시' })
  expect(data).not.toHaveProperty('primaryWorshipDate')
})

test('저장된 요일만 깨졌으면 예배는 남고 요일만 없어진다', async () => {
  await s.db.insert(siteSettings).values({ key: 'worship', value: { items: [{ ...row, weekday: 9 }] } })
  const data = await home()
  expect(data.primaryWorship).toMatchObject(row)
  expect(data.primaryWorshipDate).toBeUndefined()
})

test('요일을 보내지 않는 기존 화면도 저장되고, 잘못된 요일은 거부한다', async () => {
  for (const item of [row, { ...row, weekday: '' }, { ...row, weekday: null }]) {
    expect((await save(item)).ok).toBe(true)
    expect((await home()).primaryWorship).toEqual(row)
  }
  for (const weekday of [7, -1, 1.5, '3', '수']) expect((await save({ ...row, weekday })).fieldErrors).toHaveProperty(['worship.0.weekday'])
})

test('대표 예배가 없으면 날짜도 없다', async () => {
  await save({ ...row, isPrimary: false, weekday: 3 })
  expect(await home()).not.toHaveProperty('primaryWorshipDate')
})
