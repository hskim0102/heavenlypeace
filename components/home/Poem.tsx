import Link from 'next/link'

const MAX_LINES = 8

/** 첫 화면에는 여덟 행까지만. 연 단위로 자르고, 첫 연이 길면 여덟 행에서 자른다. */
function pick(stanzas: string[][]) {
  const out: string[][] = []
  let n = 0
  for (const s of stanzas) {
    if (n && n + s.length > MAX_LINES) break
    out.push(s.slice(0, MAX_LINES))
    n += s.length
  }
  return out
}

export function Poem({ title, href, stanzas }: { title: string; href: string; stanzas: string[][] }) {
  return (
    <article className="poem">
      <h2>시 이야기</h2>
      <h3><Link href={href}>{title}</Link></h3>
      <div className="verse">
        {pick(stanzas).map((lines, s) => <p key={s}>{lines.map((l, i) => <span key={i}>{l}</span>)}</p>)}
      </div>
      <Link className="more" href={href}>시 전체 읽기<span className="sr">: {title}</span></Link>
    </article>
  )
}
