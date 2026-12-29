import type { Metadata } from 'next'
import Link from 'next/link'
import { AdminOnly, AdminPage } from '@/components/admin/AdminPage'
import { READ, WRITE } from '@/components/admin/labels'
import s from '@/components/admin/admin.module.css'
import { GROUP } from '@/components/board/groups'
import { getAdminBoards } from '@/lib/admin/queries'
import type { BoardGroup } from '@/lib/contracts'
import { resolveAccess } from '@/lib/session/access'

export const metadata: Metadata = { title: '게시판 관리', robots: { index: false } }

export default async function Page() {
  const r = resolveAccess(await getAdminBoards(), '/admin/boards')
  if (r.access !== 'ok') return <AdminOnly />
  return (
    <AdminPage title="게시판" current="/admin/boards">
      {(Object.keys(GROUP) as BoardGroup[]).map((g, i) => {
        const boards = r.data.filter((b) => b.group === g)
        return boards.length > 0 && (
          <section key={g} aria-label={GROUP[g].label} className={i ? s.sec : undefined}>
            <h2 className="h2" style={{ marginBottom: 12 }}>{GROUP[g].label}</h2>
            <ul className={s.rows}>
              {boards.map((b) => (
                <li key={b.slug}>
                  <p className={s.grow}><b>{b.name}</b><small>읽기 {READ[b.read]}, 쓰기 {WRITE[b.write]}, 소개글 {b.hasIntro ? '있음' : '없음'}</small></p>
                  <Link className="txt" href={`/admin/boards/${b.slug}`}>설정<span className="sr">: {b.name}</span></Link>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </AdminPage>
  )
}
