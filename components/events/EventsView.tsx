'use client'

import Link from 'next/link'
import { useState } from 'react'
import { addDay, addMonth, dayParts, monthLabel } from '@/components/ui/date'
import { EmptyState } from '@/components/ui/EmptyState'
import type { EventItem, EventsPage } from '@/lib/contracts'
import { EventList } from './EventList'
import s from './events.module.css'

const NAMES = ['일', '월', '화', '수', '목', '금', '토']

export function EventsView({ data }: { data: EventsPage }) {
  const { month, today, events, openId } = data
  // auto: 넓은 화면은 달력, 좁은 화면은 목록 (CSS가 고른다)
  const [view, setView] = useState<'auto' | 'cal' | 'list'>(openId ? 'list' : 'auto')
  const [day, setDay] = useState<string | null>(null)
  const pick = (v: 'cal' | 'list') => { setView(v); setDay(null) }
  const list = <div className={s.list}>{events.length ? <EventList events={events} openId={openId} /> : <EmptyState text={`${Number(month.slice(5))}월에는 등록된 일정이 없습니다.`} />}</div>
  return (
    <div className={view === 'auto' ? s.auto : undefined}>
      <div className={s.bar}>
        <h2>{monthLabel(month)}</h2>
        <nav className={s.move} aria-label="달 이동">
          <Link className="txt" href={`/events?month=${addMonth(month, -1)}`}>이전 달</Link>
          <Link className="txt" href={`/events?month=${addMonth(month, 1)}`}>다음 달</Link>
          {today.slice(0, 7) !== month && <Link className="txt" href="/events">오늘</Link>}
        </nav>
        <Toggle view={view} pick={pick} />
      </div>
      {view !== 'list' && (
        <div className={s.cal}>
          <Calendar month={month} today={today} events={events} day={day} onDay={(d) => setDay(d === day ? null : d)} />
          {events.length === 0 && <p style={{ marginTop: 20 }}>{Number(month.slice(5))}월에는 등록된 일정이 없습니다.</p>}
          <div className={s.picked} role="status">
            {day && <><h2 className="h2">{dayParts(day).month}월 {dayParts(day).date}일 일정</h2><EventList events={events.filter((e) => e.startDate <= day && day <= e.endDate)} /></>}
          </div>
        </div>
      )}
      {view !== 'cal' && list}
    </div>
  )
}

function Toggle({ view, pick }: { view: 'auto' | 'cal' | 'list'; pick: (v: 'cal' | 'list') => void }) {
  const [wide, setWide] = useState(true)
  const cal = view === 'cal' || (view === 'auto' && wide)
  return (
    <div className={s.toggle} role="group" aria-label="보기 방식" ref={(el) => {
      if (!el) return
      const mq = matchMedia('(min-width: 64em)')
      const f = () => setWide(mq.matches)
      f()
      mq.addEventListener('change', f)
      return () => mq.removeEventListener('change', f)
    }}>
      <button type="button" aria-pressed={cal} onClick={() => pick('cal')}>달력</button>
      <button type="button" aria-pressed={!cal} onClick={() => pick('list')}>목록</button>
    </div>
  )
}

function Calendar({ month, today, events, day, onDay }: { month: string; today: string; events: EventItem[]; day: string | null; onDay: (d: string) => void }) {
  const first = `${month}-01`
  const start = addDay(first, -dayParts(first).weekdayIndex)
  const next = `${addMonth(month, 1)}-01`
  const weeks: string[][] = []
  for (let d = start; d < next; d = addDay(d, 7)) weeks.push(Array.from({ length: 7 }, (_, i) => addDay(d, i)))
  const on = (d: string) => events.filter((e) => e.startDate <= d && d <= e.endDate)
  return (
    <div>
      <div className={s.names} aria-hidden="true">{NAMES.map((n) => <span key={n}>{n}</span>)}</div>
      {weeks.map((week) => (
        <div className={s.week} key={week[0]}>
          {week.map((d, i) => {
            if (!d.startsWith(month)) return null
            const p = dayParts(d)
            const count = on(d).length
            const cls = [s.day, i === 0 && s.sun, d === today && s.today].filter(Boolean).join(' ')
            const style = { gridColumn: i + 1 }
            const name = `${p.month}월 ${p.date}일 ${p.weekday}요일${d === today ? ', 오늘' : ''}`
            return count
              ? <button key={d} type="button" className={cls} style={style} aria-pressed={d === day} aria-label={`${name}, 일정 ${count}건`} onClick={() => onDay(d)}><span>{p.date}</span><i /></button>
              : <span key={d} className={cls} style={style}><span aria-hidden="true">{p.date}</span>{d === today && <span className="sr">{name}</span>}</span>
          })}
          <Lanes week={week} month={month} events={events} onDay={onDay} />
        </div>
      ))}
    </div>
  )
}

/** 한 주에 두 줄까지 놓고, 넘치는 날에는 "외 N건"을 보인다. */
function Lanes({ week, month, events, onDay }: { week: string[]; month: string; events: EventItem[]; onDay: (d: string) => void }) {
  const lanes: boolean[][] = [Array(7).fill(false), Array(7).fill(false)]
  const hidden = Array<number>(7).fill(0)
  const placed: { e: EventItem; from: number; to: number; lane: number }[] = []
  for (const e of events) {
    const idx = week.flatMap((d, i) => (d.startsWith(month) && e.startDate <= d && d <= e.endDate ? [i] : []))
    const from = idx[0]
    const to = idx.at(-1)
    if (from === undefined || to === undefined) continue
    const lane = lanes.findIndex((l) => l.slice(from, to + 1).every((x) => !x))
    if (lane < 0) { idx.forEach((i) => { hidden[i] = (hidden[i] ?? 0) + 1 }); continue }
    lanes[lane]?.fill(true, from, to + 1)
    placed.push({ e, from, to, lane })
  }
  return (
    <>
      {placed.map(({ e, from, to, lane }) => (
        <Link key={e.id} href={e.href} title={e.title} className={e.startDate === e.endDate ? s.ev : `${s.ev} ${s.long}`} style={{ gridRow: lane + 2, gridColumn: `${from + 1} / ${to + 2}` }}>
          {e.visibility === 'member' && <span className="badge">교인</span>}{e.title}
        </Link>
      ))}
      {hidden.map((n, i) => {
        const d = week[i]
        return n > 0 && d ? <button key={d} type="button" className={s.extra} style={{ gridColumn: i + 1 }} onClick={() => onDay(d)}>외 {n}건</button> : null
      })}
    </>
  )
}
