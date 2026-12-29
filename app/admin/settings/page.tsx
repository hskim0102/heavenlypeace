import type { Metadata } from 'next'
import { AdminOnly, AdminPage } from '@/components/admin/AdminPage'
import { SettingsForm } from '@/components/admin/SettingsForm'
import { getAdminSettings } from '@/lib/admin/queries'
import { resolveAccess } from '@/lib/session/access'

export const metadata: Metadata = { title: '교회 정보', robots: { index: false } }

export default async function Page() {
  const r = resolveAccess(await getAdminSettings(), '/admin/settings')
  if (r.access !== 'ok') return <AdminOnly />
  return <AdminPage title="교회 정보" current="/admin/settings"><SettingsForm data={r.data} /></AdminPage>
}
