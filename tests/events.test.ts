import { expect, test } from 'vitest'
import { events } from '@/lib/db/schema'
import * as calendar from '@/lib/events/service'
import * as site from '@/lib/site/service'
import { form, setup } from './helpers'

const s = setup()
const save = (values: Record<string, string>) => calendar.saveEvent(s.as('admin'), form({ title: '일정', startDate: '2026-12-30', visibility: 'public', ...values }))
const titles = async (month?: string, now?: Date) => (await calendar.getEventsPage(s.as('guest', now), { month })).events.map((event) => event.title)

test('달을 걸친 일정은 두 달 모두에 나온다', async () => {
  await save({ title: '걸침', startDate: '2026-12-31', endDate: '2027-01-02', allDay: 'on' })
  await save({ title: '하루', startDate: '2027-01-01', startTime: '11:00', endTime: '12:00' })
  expect(await titles('2026-12')).toEqual(['걸침'])
  expect(await titles('2027-01')).toEqual(['걸침', '하루'])
  expect(await titles('2027-02')).toEqual([])
})

test('오늘과 이번 달은 한국 시간이다', async () => {
  const now = new Date('2026-12-31T15:30:00Z')
  await save({ title: '어제', startDate: '2026-12-31' })
  await save({ title: '오늘', startDate: '2027-01-01' })
  expect(await calendar.getEventsPage(s.as('guest', now), {})).toMatchObject({ month: '2027-01', today: '2027-01-01' })
  const home = await site.getHome(s.as('guest', now))
  expect(home.events.map((event) => event.title)).toEqual(['오늘'])
  expect(home.today).toBe('2027-01-01')
})

test.each([
  ['title', { title: '' }], ['startDate', { startDate: '2027-02-30' }], ['endDate', { startDate: '2027-01-02', endDate: '2027-01-01' }],
  ['endTime', { startTime: '11:00', endTime: '10:00' }], ['startTime', { endTime: '10:00' }], ['visibility', { visibility: 'all' }],
])('입력 오류 %s', async (field, values) => {
  expect((await save(values as Record<string, string>)).fieldErrors).toHaveProperty(field)
  expect(await s.db.select().from(events)).toEqual([])
})

test('공개 범위를 고르지 않으면 교인만 본다', async () => {
  expect((await save({ visibility: '' })).ok).toBe(true)
  expect(await titles('2026-12')).toEqual([])
})

test('고치고 지운다', async () => {
  await save({ startTime: '11:00', place: '예배당' })
  const [row] = await s.db.select().from(events)
  const id = String(row!.id)
  expect(await calendar.getAdminEvent(s.as('admin'), id)).toMatchObject({ data: { startTime: '11:00', allDay: false, place: '예배당' } })
  await save({ id, title: '바꿈', allDay: 'on', startTime: '11:00' })
  expect(await s.db.select().from(events)).toMatchObject([{ title: '바꿈', startTime: null, place: '' }])
  expect((await calendar.deleteEvent(s.as('admin'), form({ id }))).ok).toBe(true)
  expect((await calendar.deleteEvent(s.as('admin'), form({ id }))).ok).toBe(false)
  expect((await save({ id })).ok).toBe(false)
})
