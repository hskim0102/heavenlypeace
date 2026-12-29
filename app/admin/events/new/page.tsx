import type { Metadata } from 'next'
import { AdminOnly, AdminPage } from '@/components/admin/AdminPage'
import { EventForm } from '@/components/admin/EventForm'
import { str, type Search } from '@/components/ui/params'
import { getAdminEvents } from '@/lib/admin/queries'
import { resolveAccess } from '@/lib/session/access'

export const metadata: Metadata = { title: '새 일정', robots: { index: false } }

export default async function Page({ searchParams }: { searchParams: Search }) {
  const r = resolveAccess(await getAdminEvents({ month: str((await searchParams).month) }), '/admin/events/new')
  if (r.access !== 'ok') return <AdminOnly />
  const { month, today } = r.data
  return <AdminPage title="새 일정" current="/admin/events"><EventForm defaultDate={today.startsWith(month) ? today : `${month}-01`} back={`/admin/events?month=${month}`} /></AdminPage>
}
