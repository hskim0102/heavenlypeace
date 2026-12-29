import type { Metadata } from 'next'
import Link from 'next/link'
import { AdminOnly, AdminPage } from '@/components/admin/AdminPage'
import s from '@/components/admin/admin.module.css'
import { getAdminHome } from '@/lib/admin/queries'
import { resolveAccess } from '@/lib/session/access'

export const metadata: Metadata = { title: '관리', robots: { index: false } }

export default async function Page() {
  const r = resolveAccess(await getAdminHome(), '/admin')
  if (r.access !== 'ok') return <AdminOnly />
  const { pendingCount, missing } = r.data
  return (
    <AdminPage title="관리" current="/admin">
      <section aria-labelledby="h-todo">
        <h2 className="h2" id="h-todo" style={{ marginBottom: 12 }}>할 일</h2>
        <ul className={s.todo}>
          {pendingCount > 0 && <li>승인을 기다리는 사람이 {pendingCount}명 있습니다. <Link className="more" href="/admin/members">확인하기</Link></li>}
          {pendingCount === 0 && missing.length === 0 && <li>지금 처리할 일이 없습니다.</li>}
          {missing.length > 0 && <li>아직 입력하지 않은 교회 정보가 {missing.length}개 있습니다.</li>}
        </ul>
      </section>
      {missing.length > 0 && (
        <section className={s.sec} aria-labelledby="h-miss">
          <h2 className="h2" id="h-miss">비어 있는 교회 정보</h2>
          <ul className={s.todo}>{missing.map((m) => <li key={m.label}>{m.label}<Link className="more" href={m.href}>입력하기<span className="sr">: {m.label}</span></Link></li>)}</ul>
        </section>
      )}
    </AdminPage>
  )
}
