import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { AdminOnly, AdminPage } from '@/components/admin/AdminPage'
import { BoardForm } from '@/components/admin/BoardForm'
import { getAdminBoard } from '@/lib/admin/queries'
import { resolveAccess } from '@/lib/session/access'

export const metadata: Metadata = { title: '게시판 설정', robots: { index: false } }

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const r = resolveAccess(await getAdminBoard(slug), `/admin/boards/${slug}`)
  if (r.access === 'notfound') notFound()
  if (r.access === 'forbidden') return <AdminOnly />
  return <AdminPage title={`${r.data.name} 설정`} current="/admin/boards"><BoardForm board={r.data} /></AdminPage>
}
