import Link from 'next/link'
import type { ReactNode } from 'react'

export type Fact = { label: string; value?: ReactNode; wait?: string }

/** 이름과 값. 값이 없고 wait가 있으면 준비 중 문구를, 관리자에게는 입력하기 링크를 보인다. */
export function Facts({ items, editHref }: { items: Fact[]; editHref?: string }) {
  const shown = items.filter((i) => i.value || i.wait)
  if (!shown.length) return null
  return (
    <dl className="facts">
      {shown.map((i) => (
        <div key={i.label}>
          <dt>{i.label}</dt>
          {i.value ? <dd>{i.value}</dd> : (
            <dd className="wait">{i.wait}{editHref && <> <Link className="txt" href={editHref}>입력하기</Link></>}</dd>
          )}
        </div>
      ))}
    </dl>
  )
}
