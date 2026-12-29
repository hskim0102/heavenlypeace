'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import type { MenuGroup } from '@/lib/contracts'

export const isCurrent = (path: string, href: string) => path === href || path.startsWith(`${href}/`)
export const inGroup = (path: string, g: MenuGroup) => isCurrent(path, g.href) || g.items.some((i) => isCurrent(path, i.href))

export function MainNav({ menu }: { menu: MenuGroup[] }) {
  const path = usePathname()
  const [open, setOpen] = useState<string | null>(null)
  const nav = useRef<HTMLElement>(null)

  useEffect(() => {
    if (!open) return
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (nav.current?.contains(document.activeElement)) nav.current.querySelector<HTMLElement>(`[data-key="${open}"]`)?.focus()
      setOpen(null)
    }
    const down = (e: PointerEvent) => { if (!nav.current?.contains(e.target as Node)) setOpen(null) }
    document.addEventListener('keydown', key)
    document.addEventListener('pointerdown', down)
    return () => { document.removeEventListener('keydown', key); document.removeEventListener('pointerdown', down) }
  }, [open])

  return (
    <nav className="gnb" aria-label="주 메뉴" ref={nav}>
      <ul>
        {menu.map((g) => {
          const has = g.items.length > 0
          const shown = open === g.key
          return (
            <li key={g.key} className={has ? 'has' : undefined}
              onPointerEnter={(e) => { if (e.pointerType === 'mouse') setOpen(has ? g.key : null) }}
              onPointerLeave={(e) => { if (e.pointerType === 'mouse') setOpen(null) }}
              onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen((o) => (o === g.key ? null : o)) }}>
              <Link className="topic" href={g.href} aria-current={inGroup(path, g) ? 'true' : undefined} onClick={() => setOpen(null)}>
                {g.label}{g.membersOnly && !has && <small className="badge">교인</small>}
              </Link>
              {has && <button type="button" className="more-btn" data-key={g.key} aria-expanded={shown} aria-label={`${g.label} 하위 메뉴`} onClick={(e) => { if (e.detail === 0 || !shown) setOpen(shown ? null : g.key) }} />}
              {has && (
                <ul className="sub" hidden={!shown}>
                  {g.items.map((i) => <li key={i.href}><Link href={i.href} aria-current={isCurrent(path, i.href) ? 'page' : undefined} onClick={() => setOpen(null)}>{i.label}</Link></li>)}
                </ul>
              )}
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
