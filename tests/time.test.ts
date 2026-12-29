import { expect, test } from 'vitest'
import { safeNext } from '@/lib/auth/next-path'
import { isDate, isTime, kstDate, monthRange, nextSunday, parseMonth } from '@/lib/time'

test('한국 날짜', () => {
  expect(kstDate(new Date('2026-12-31T14:59:59Z'))).toBe('2026-12-31')
  expect(kstDate(new Date('2026-12-31T15:00:00Z'))).toBe('2027-01-01')
  expect(parseMonth('2027-13', new Date('2026-12-31T15:00:00Z'))).toBe('2027-01')
  expect(monthRange('2028-02')).toEqual({ first: '2028-02-01', last: '2028-02-29' })
  expect([isDate('2027-02-29'), isDate('2028-02-29'), isDate('0001-01-01'), isTime('24:00'), isTime('09:30')]).toEqual([false, true, false, false, true])
})

test('다음 주일은 한국 시간으로, 주일 당일이면 그날', () => {
  expect(nextSunday(new Date('2027-01-02T14:59:00Z'))).toBe('2027-01-03') // 토요일 밤
  expect(nextSunday(new Date('2027-01-02T15:00:00Z'))).toBe('2027-01-03') // 주일 0시
  expect(nextSunday(new Date('2027-01-03T14:59:00Z'))).toBe('2027-01-03') // 주일 밤
  expect(nextSunday(new Date('2027-01-03T15:00:00Z'))).toBe('2027-01-10') // 월요일 0시
})

test.each([
  ['/board/story/3?page=2#c', '/board/story/3?page=2#c'], ['/events?month=2027-01&open=1#event-1', '/events?month=2027-01&open=1#event-1'],
  ['//evil.example', '/nanum'], ['/\\evil.example', '/nanum'], ['https://evil.example', '/nanum'], ['/.//evil.example', '/nanum'], ['/\tevil', '/nanum'],
  ['javascript:alert(1)', '/nanum'], ['/login?next=/login', '/nanum'], ['/api/files/1', '/nanum'], ['', '/nanum'], [undefined, '/nanum'],
])('돌아갈 주소 %s', (input, output) => expect(safeNext(input)).toBe(output))
