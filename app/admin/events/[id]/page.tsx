import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { AdminOnly, AdminPage } from '@/components/admin/AdminPage'
import { EventForm } from '@/components/admin/EventForm'
import { getAdminEvent } from '@/lib/admin/queries'
import { resolveAccess } from '@/lib/session/access'

export const metadata: Metadata = { title: '일정 고치기', robots: { index: false } }

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const r = resolveAccess(await getAdminEvent(id), `/admin/events/${id}`)
  if (r.access === 'notfound') notFound()
  if (r.access === 'forbidden') return <AdminOnly />
  return <AdminPage title="일정 고치기" current="/admin/events"><EventForm event={r.data} back={`/admin/events?month=${r.data.startDate.slice(0, 7)}`} /></AdminPage>
}
