import type { Metadata } from 'next'
import Link from 'next/link'
import { AdminOnly, AdminPage } from '@/components/admin/AdminPage'
import { MemberRow, PendingMember } from '@/components/admin/Members'
import s from '@/components/admin/admin.module.css'
import { EmptyState } from '@/components/ui/EmptyState'
import { Pager } from '@/components/ui/Pager'
import { str, type Search } from '@/components/ui/params'
import { getAdminMembers } from '@/lib/admin/queries'
import { resolveAccess } from '@/lib/session/access'

export const metadata: Metadata = { title: '회원 관리', robots: { index: false } }

export default async function Page({ searchParams }: { searchParams: Search }) {
  const q = await searchParams
  const r = resolveAccess(await getAdminMembers({ page: str(q.page), q: str(q.q) }), '/admin/members')
  if (r.access !== 'ok') return <AdminOnly />
  const { pending, members, query } = r.data
  return (
    <AdminPage title="회원" current="/admin/members">
      <section aria-labelledby="h-wait">
        <h2 className="h2" id="h-wait" style={{ marginBottom: 12 }}>승인 대기</h2>
        {pending.length ? <ul className={s.rows}>{pending.map((m) => <PendingMember key={m.id} m={m} />)}</ul> : <EmptyState text="승인을 기다리는 사람이 없습니다." />}
      </section>
      <section className={s.sec} aria-labelledby="h-all">
        <h2 className="h2" id="h-all">전체 회원</h2>
        <form className={s.search} role="search" action="/admin/members" key={query}>
          <label className="sr" htmlFor="member-q">이름으로 회원 찾기</label>
          <input className="input" id="member-q" name="q" type="search" placeholder="이름" defaultValue={query} />
          <button className="btn line sm">찾기</button>
          {query && <Link className="txt" href="/admin/members">전체 보기</Link>}
        </form>
        {members.items.length ? <ul className={s.rows}>{members.items.map((m) => <MemberRow key={`${m.id}-${m.role}`} m={m} />)}</ul> : <EmptyState text="맞는 회원이 없습니다." />}
        <Pager page={members.page} totalPages={members.totalPages} base="/admin/members" params={{ q: query }} />
      </section>
    </AdminPage>
  )
}
