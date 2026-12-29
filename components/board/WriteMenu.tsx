'use client'

import Link from 'next/link'
import { useEffect, useRef } from 'react'
import s from './board.module.css'

export function WriteMenu({ boards }: { boards: { name: string; href: string }[] }) {
  const ref = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const down = (e: PointerEvent) => { if (!el.contains(e.target as Node)) el.open = false }
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && el.open) { el.open = false; el.querySelector('summary')?.focus() } }
    document.addEventListener('pointerdown', down)
    document.addEventListener('keydown', key)
    return () => { document.removeEventListener('pointerdown', down); document.removeEventListener('keydown', key) }
  }, [])
  if (!boards.length) return null
  return (
    <details className={s.write} ref={ref}>
      <summary className="btn">글쓰기</summary>
      <ul aria-label="글을 쓸 게시판">{boards.map((b) => <li key={b.href}><Link href={b.href}>{b.name}</Link></li>)}</ul>
    </details>
  )
}
