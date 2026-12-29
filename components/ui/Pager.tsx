import Link from 'next/link'
import s from './Pager.module.css'

export function Pager({ page, totalPages, base, params }: { page: number; totalPages: number; base: string; params?: Record<string, string | undefined> }) {
  if (totalPages <= 1) return null
  const href = (n: number) => {
    const q = new URLSearchParams()
    for (const [k, v] of Object.entries(params ?? {})) if (v) q.set(k, v)
    if (n > 1) q.set('page', String(n))
    return q.size ? `${base}?${q}` : base
  }
  const from = Math.max(1, Math.min(page - 2, totalPages - 4))
  const pages = Array.from({ length: Math.min(5, totalPages) }, (_, i) => from + i)
  return (
    <nav className={s.pager} aria-label="쪽 이동">
      {page > 1 && <Link href={href(page - 1)} rel="prev">이전</Link>}
      {pages.map((n) => <Link key={n} href={href(n)} aria-label={`${n}쪽`} aria-current={n === page ? 'page' : undefined}>{n}</Link>)}
      {page < totalPages && <Link href={href(page + 1)} rel="next">다음</Link>}
    </nav>
  )
}
