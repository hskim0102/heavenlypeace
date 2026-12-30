import Link from 'next/link'
import type { HomeData } from '@/lib/contracts'
import { addDay, dayParts } from '@/components/ui/date'

/** 오늘부터 이레. 일정이 없어도 날짜와 예배하는 날은 보인다. */
export function Week({ data }: { data: HomeData }) {
  const { events, today } = data
  const worship = [data.primaryWorship, ...data.otherWorship].filter((w) => w !== undefined)
  const known = worship.some((w) => w.weekday !== undefined)
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = addDay(today, i)
    const d = dayParts(date)
    const names = worship.filter((w) => w.weekday === d.weekdayIndex).map((w) => w.name)
    // 예배를 아직 등록하지 않았으면 주일만 알린다
    if (!worship.length && !known && d.weekdayIndex === 0) names.push('주일')
    return { ...d, key: date, names: [...names, ...events.filter((e) => e.startDate <= date && e.endDate >= date).map((e) => e.title)] }
  })
  return (
    <section className="days" aria-labelledby="h-days">
      <div className="wrap">
        <div className="head-row rise">
          <h2 id="h-days">이번 주, 그리고<br />다가오는 일정</h2>
          <Link className="more" href="/events">달력으로 보기</Link>
        </div>
        <ol className="week rise">
          {days.map((d, i) => (
            <li key={d.key} className={i === 0 ? 'now' : d.names.length ? 'on' : undefined}>
              <span className="wd">{i === 0 ? '오늘' : d.weekday}{i === 0 && <span className="sr"> {d.weekday}요일</span>}</span>
              <time dateTime={d.key}><span className="sr">{d.month}월 </span>{d.date}<span className="sr">일</span></time>
              {d.names.length > 0 && <span className="what">{d.names[0]}{d.names.length > 1 && ` 외 ${d.names.length - 1}`}</span>}
            </li>
          ))}
        </ol>
        {events.length > 0 ? (
          <ul className="coming">
            {events.map((e) => {
              const d = dayParts(e.startDate)
              return (
                <li key={e.id} className="rise"><Link href={e.href}>
                  <time dateTime={e.startDate}><b>{d.date}</b><small>{d.month}월 {d.weekday}요일</small></time>
                  <span className="t">{e.title}</span>
                  {e.place && <span className="p">{e.place}</span>}
                </Link></li>
              )
            })}
          </ul>
        ) : <p className="wait none">새 공개 일정이 정해지면 이곳에 알려 드립니다.</p>}
      </div>
    </section>
  )
}
