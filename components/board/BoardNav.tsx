import Link from 'next/link'
import type { BoardSummary } from '@/lib/contracts'
import s from './board.module.css'

/** 넓은 화면은 왼쪽 목록, 좁은 화면은 펼침 칸. 하나만 보이므로 이름이 겹쳐 읽히지 않는다. */
export function BoardNav({ boards, current, home, label }: { boards: BoardSummary[]; current: string; home?: { label: string; href: string }; label: string }) {
  const items = [...(home ? [{ slug: '', name: home.label, href: home.href, hasNew: false }] : []), ...boards]
  if (items.length < 2) return <div />
  const list = (
    <ul>
      {items.map((b) => (
        <li key={b.href}>
          <Link href={b.href} aria-current={b.href === current ? 'page' : undefined}>
            <span>{b.name}</span>
            {b.hasNew && <span className={s.new}><i className="dot" />새 글</span>}
          </Link>
        </li>
      ))}
    </ul>
  )
  return (
    <div>
      <nav className={s.navpc} aria-label={label}>{list}</nav>
      <details className={s.navmo} key={current}>
        <summary>{items.find((b) => b.href === current)?.name ?? label}</summary>
        <nav aria-label={label}>{list}</nav>
      </details>
    </div>
  )
}
