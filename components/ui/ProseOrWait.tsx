import Link from 'next/link'
import { Prose } from './Prose'

export function ProseOrWait({ html, wait, editHref }: { html?: string; wait: string; editHref?: string }) {
  if (html) return <Prose html={html} />
  return <p className="wait">{wait}{editHref && <> <Link className="txt" href={editHref}>입력하기</Link></>}</p>
}
