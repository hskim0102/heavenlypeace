import type { DateOnly, Month } from '@/lib/contracts'

const DAY = 86_400_000
const KST = 9 * 3_600_000 // 한국은 서머타임이 없다

/** 한국 날짜 'YYYY-MM-DD' */
export const kstDate = (at: Date): DateOnly => new Date(at.getTime() + KST).toISOString().slice(0, 10)
export const kstMonth = (at: Date): Month => kstDate(at).slice(0, 7)
export const kstYear = (at: Date): number => Number(kstDate(at).slice(0, 4))

export function addDays(date: DateOnly, days: number): DateOnly {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10)
}

/** 주일 당일이면 그날, 아니면 다음 주일 */
export const nextSunday = (at: Date): DateOnly => nextWeekday(at, 0)

/** 오늘을 포함해 그 요일이 가장 먼저 오는 한국 날짜. 0이 일요일 */
export function nextWeekday(at: Date, weekday: number): DateOnly {
  const today = kstDate(at)
  return addDays(today, (weekday - new Date(`${today}T00:00:00Z`).getUTCDay() + 7) % 7)
}

export function isDate(value: string): value is DateOnly {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const time = Date.parse(`${value}T00:00:00Z`)
  if (Number.isNaN(time) || new Date(time).toISOString().slice(0, 10) !== value) return false
  const year = Number(value.slice(0, 4))
  return year >= 2000 && year <= 2100
}

export const isTime = (value: string): boolean => /^([01]\d|2[0-3]):[0-5]\d$/.test(value)

export function parseMonth(value: string | undefined, now: Date): Month {
  return value && isDate(`${value}-01`) ? value : kstMonth(now)
}

export function monthRange(month: Month): { first: DateOnly; last: DateOnly } {
  const [year, m] = month.split('-').map(Number) as [number, number]
  return { first: `${month}-01`, last: new Date(Date.UTC(year, m, 0)).toISOString().slice(0, 10) }
}
