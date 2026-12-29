import type { ReactNode } from 'react'
import { BoardNav } from '@/components/board/BoardNav'
import { PageTop } from '@/components/site/PageTop'
import { Notice } from '@/components/ui/Notice'

const MENU = [['관리 첫 화면', '/admin'], ['회원', '/admin/members'], ['게시판', '/admin/boards'], ['일정', '/admin/events'], ['교회 정보', '/admin/settings']] as const

export function AdminPage({ title, current, action, children }: { title: string; current: (typeof MENU)[number][1]; action?: ReactNode; children: ReactNode }) {
  return (
    <>
      <PageTop title={title} action={action} />
      <div className="wrap cols two" style={{ paddingTop: 36 }}>
        <BoardNav label="관리 메뉴" current={current} boards={MENU.map(([name, href]) => ({ slug: href, name, href }))} />
        <div>{children}</div>
      </div>
    </>
  )
}
export const AdminOnly = () => <Notice title="관리자만 볼 수 있는 화면입니다" text="필요하면 교회 관리자에게 말씀해 주세요." href="/nanum" action="나눔마당으로" />
