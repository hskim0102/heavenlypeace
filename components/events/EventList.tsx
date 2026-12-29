import { dayParts, eventWhen } from '@/components/ui/date'
import type { EventItem } from '@/lib/contracts'
import s from './events.module.css'

export function EventList({ events, openId }: { events: EventItem[]; openId?: number }) {
  return (
    <ul className={s.items}>
      {events.map((e) => {
        const d = dayParts(e.startDate)
        return (
          <li key={e.id} id={`event-${e.id}`}>
            <details open={e.id === openId}>
              <summary>
                <time dateTime={e.startDate}>{d.month}월 {d.date}일<small>{d.weekday}</small></time>
                <b>{e.title}{e.visibility === 'member' && <span className="badge">교인</span>}</b>
              </summary>
              <div className={s.more}>
                <dl>
                  <dt>때</dt><dd>{eventWhen(e)}</dd>
                  {e.place && <><dt>장소</dt><dd>{e.place}</dd></>}
                </dl>
                {e.description && <p>{e.description}</p>}
              </div>
            </details>
          </li>
        )
      })}
    </ul>
  )
}
