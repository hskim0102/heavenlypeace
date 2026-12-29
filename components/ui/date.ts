import type { DateOnly, EventItem, IsoDateTime, Month, Worship } from '@/lib/contracts'

const ZONE = 'Asia/Seoul'
export const DAYS = ['일', '월', '화', '수', '목', '금', '토']
const parts = new Intl.DateTimeFormat('en-CA', { timeZone: ZONE, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })

function split(date: Date) {
  const p = Object.fromEntries(parts.formatToParts(date).map((x) => [x.type, x.value]))
  return { day: `${p.year}-${p.month}-${p.day}`, year: Number(p.year), month: Number(p.month), date: Number(p.day), hour: Number(p.hour), minute: p.minute ?? '00' }
}
const utc = (day: DateOnly) => new Date(`${day}T00:00:00Z`)

/** 오늘 07:40, 어제, 12월 21일, 2025년 12월 21일 */
export function shortDate(iso: IsoDateTime, now = new Date()): string {
  const d = split(new Date(iso))
  const today = split(now)
  const diff = (utc(today.day).getTime() - utc(d.day).getTime()) / 86_400_000
  if (diff === 0) return `오늘 ${String(d.hour).padStart(2, '0')}:${d.minute}`
  if (diff === 1) return '어제'
  return d.year === today.year ? `${d.month}월 ${d.date}일` : `${d.year}년 ${d.month}월 ${d.date}일`
}
export function longDate(iso: IsoDateTime, withTime = false): string {
  const d = split(new Date(iso))
  const day = `${d.year}년 ${d.month}월 ${d.date}일`
  if (!withTime) return day
  return `${day} ${d.hour < 12 ? '오전' : '오후'} ${d.hour % 12 || 12}:${d.minute}`
}
export function dayParts(day: DateOnly) {
  const [year = 0, month = 0, date = 0] = day.split('-').map(Number)
  const weekdayIndex = utc(day).getUTCDay()
  return { year, month, date, weekday: DAYS[weekdayIndex] ?? '', weekdayIndex }
}
/** 수요일 오후 7시. 시간 칸에 요일까지 적어 둔 자료는 두 번 쓰지 않는다. */
export function worshipTime({ weekday, time }: Worship) {
  if (weekday === undefined || /주일|[일월화수목금토]요일/.test(time)) return time
  return `${DAYS[weekday]}요일 ${time}`.trim()
}
export function monthLabel(month: Month) {
  const [y = 0, m = 1] = month.split('-').map(Number)
  return `${y}년 ${m}월`
}
export function addMonth(month: Month, n: number): Month {
  const [y = 0, m = 1] = month.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7)
}
export function addDay(day: DateOnly, n: number): DateOnly {
  return new Date(utc(day).getTime() + n * 86_400_000).toISOString().slice(0, 10)
}
export function timeLabel(time: string) {
  const [h = 0, m = 0] = time.split(':').map(Number)
  return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}시${m ? ` ${m}분` : ''}`
}
/** 1월 3일 일요일 오전 11시 ~ 1월 5일 */
export function eventWhen(e: EventItem) {
  const s = dayParts(e.startDate)
  const t = dayParts(e.endDate)
  let text = `${s.month}월 ${s.date}일 ${s.weekday}요일`
  if (e.startTime) text += ` ${timeLabel(e.startTime)}`
  if (e.endDate !== e.startDate) text += `부터 ${t.month}월 ${t.date}일 ${t.weekday}요일${e.endTime ? ` ${timeLabel(e.endTime)}` : ''}까지`
  else if (e.endTime) text += `부터 ${timeLabel(e.endTime)}까지`
  return text
}
export function fileSize(bytes: number) {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))}KB` : `${(bytes / 1024 / 1024).toFixed(1)}MB`
}
