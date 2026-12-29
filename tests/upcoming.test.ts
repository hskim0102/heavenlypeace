import { expect, test } from 'vitest'
import * as board from '@/lib/boards/service'
import { events } from '@/lib/db/schema'
import * as calendar from '@/lib/events/service'
import { form, setup } from './helpers'

const s = setup()
const add = (title: string, startDate: string, endDate = startDate, visibility: 'public' | 'member' = 'member') =>
  s.db.insert(events).values({ title, startDate, endDate, visibility })
const titles = async (now?: Date) => {
  const result = await board.getNanum(s.as('member', now))
  if (result.access !== 'ok') throw new Error()
  return result.data.events.map((event) => event.title)
}

test('나눔마당 일정은 진행 중인 것과 다가오는 것 5건이다', async () => {
  await add('끝남', '2026-12-20', '2026-12-28')
  for (const day of ['05', '04', '03', '02', '01']) await add(`1월 ${day}`, `2027-01-${day}`)
  await add('진행 중', '2026-12-27', '2026-12-29', 'public')
  await add('오늘', '2026-12-29')
  expect(await titles()).toEqual(['진행 중', '오늘', '1월 01', '1월 02', '1월 03'])
})

test('오늘은 한국 시간이다', async () => {
  await add('31일', '2026-12-31')
  await add('1일', '2027-01-01')
  expect(await titles(new Date('2026-12-31T14:59:59Z'))).toEqual(['31일', '1일'])
  expect(await titles(new Date('2026-12-31T15:00:00Z'))).toEqual(['1일'])
})

test('시작 날짜만 틀리면 시작 날짜 오류만 나온다', async () => {
  const errors = async (values: Record<string, string>) =>
    Object.keys((await calendar.saveEvent(s.as('admin'), form({ title: '일정', visibility: 'member', ...values }))).fieldErrors ?? {})
  expect(await errors({ startDate: '', endDate: '' })).toEqual(['startDate'])
  expect(await errors({ startDate: '', endDate: '2027-01-02' })).toEqual(['startDate'])
  expect(await errors({ startDate: '2027-02-30', endDate: '2027-01-02' })).toEqual(['startDate'])
  expect(await errors({ startDate: '2027-01-02', endDate: '2027-02-30' })).toEqual(['endDate'])
  expect((await errors({ startDate: '', endDate: '2027-02-30' })).sort()).toEqual(['endDate', 'startDate'])
  expect(await errors({ startDate: '2027-01-02', endDate: '' })).toEqual([])
})
