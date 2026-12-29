'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'
import type { MenuGroup, Role } from '@/lib/contracts'
import { LogoutButton } from './LogoutButton'
import { isCurrent } from './MainNav'

export function MenuDialog({ menu, viewer }: { menu: MenuGroup[]; viewer: { role: Role } }) {
  const ref = useRef<HTMLDialogElement>(null)
  const path = usePathname()
  const { role } = viewer
  const close = () => ref.current?.close()

  useEffect(() => { ref.current?.close() }, [path])
  // 화면이 넓어져 메뉴 단추가 사라지면 닫는다
  useEffect(() => {
    const mq = matchMedia('(min-width: 64em)')
    const f = () => { if (mq.matches) ref.current?.close() }
    mq.addEventListener('change', f)
    return () => mq.removeEventListener('change', f)
  }, [])

  return (
    <>
      <button type="button" className="menu-btn" aria-haspopup="dialog" onClick={() => ref.current?.showModal()}>메뉴</button>
      <dialog className="menu" aria-label="전체 메뉴" ref={ref}>
        <div className="bar">
          <Link className="mark" href="/" onClick={close}>하늘평화교회</Link>
          <button type="button" onClick={close}>닫기</button>
        </div>
        <nav>
          {menu.map((g) => (
            <div key={g.key}>
              <h2><Link href={g.href} onClick={close}>{g.label}</Link></h2>
              {g.items.length > 0
                ? <ul>{g.items.map((i) => <li key={i.href}><Link href={i.href} onClick={close} aria-current={isCurrent(path, i.href) ? 'page' : undefined}>{i.label}</Link></li>)}</ul>
                : g.membersOnly && <p>{role === 'pending' ? '승인된 뒤에 볼 수 있습니다' : '로그인하면 볼 수 있습니다'}</p>}
            </div>
          ))}
        </nav>
        <div className="foot">
          {role === 'guest' && <Link className="btn" href="/login" onClick={close}>로그인</Link>}
          {role === 'pending' && <Link className="btn" href="/pending" onClick={close}>승인 대기 중</Link>}
          {role === 'admin' && <Link className="btn" href="/admin" onClick={close}>관리</Link>}
          {role !== 'guest' && role !== 'pending' && <Link className="btn line" href="/me" onClick={close}>내 정보</Link>}
          {role !== 'guest' && <LogoutButton />}
        </div>
      </dialog>
    </>
  )
}
