import type { Metadata } from 'next'
import Link from 'next/link'
import { AdminOnly, AdminPage } from '@/components/admin/AdminPage'
import { DeleteEvent } from '@/components/admin/EventForm'
import s from '@/components/admin/admin.module.css'
import { addMonth, dayParts, eventWhen, monthLabel } from '@/components/ui/date'
import { EmptyState } from '@/components/ui/EmptyState'
import { str, type Search } from '@/components/ui/params'
import { getAdminEvents } from '@/lib/admin/queries'
import { resolveAccess } from '@/lib/session/access'

export const metadata: Metadata = { title: '일정 관리', robots: { index: false } }

export default async function Page({ searchParams }: { searchParams: Search }) {
  const r = resolveAccess(await getAdminEvents({ month: str((await searchParams).month) }), '/admin/events')
  if (r.access !== 'ok') return <AdminOnly />
  const { month, events } = r.data
  return (
    <AdminPage title="일정" current="/admin/events" action={<Link className="btn" href={`/admin/events/new?month=${month}`}>새 일정</Link>}>
      <div className="acts" style={{ marginBottom: 16 }}>
        <h2 className="h2">{monthLabel(month)}</h2>
        <Link className="txt" href={`/admin/events?month=${addMonth(month, -1)}`}>이전 달</Link>
        <Link className="txt" href={`/admin/events?month=${addMonth(month, 1)}`}>다음 달</Link>
      </div>
      {events.length ? (
        <ul className={s.rows}>
          {events.map((e) => {
            const d = dayParts(e.startDate)
            return (
              <li key={e.id}>
                <time className={s.date} dateTime={e.startDate}>{d.month}월 {d.date}일 {d.weekday}</time>
                <p className={s.grow}><b>{e.title}</b>{e.visibility === 'public' ? '누구나' : '교인만'}<small>{eventWhen(e)}{e.place && `, ${e.place}`}</small></p>
                <div className={s.acts}><Link className="txt" href={`/admin/events/${e.id}`}>고치기<span className="sr">: {e.title}</span></Link><DeleteEvent id={e.id} title={e.title} /></div>
              </li>
            )
          })}
        </ul>
      ) : <EmptyState text={`${Number(month.slice(5))}월에는 등록된 일정이 없습니다.`} />}
    </AdminPage>
  )
}
