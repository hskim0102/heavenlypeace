import Link from 'next/link'
import type { PracticeItem } from '@/lib/contracts'
import { SCENES } from '@/components/site/scenes'
import { Sky } from '@/components/site/Sky'

/** 새벽에서 밤까지 이어지는 다섯 하늘에 수련을 하나씩 놓는다. */
export function Practices({ items, words }: { items: PracticeItem[]; words: string }) {
  return (
    <section className="practice" aria-labelledby="h-practice">
      <p className="drift" aria-hidden="true">{words}</p>
      <div className="wrap">
        <div className="intro rise">
          <h2 id="h-practice">{items.length === 5 ? <>새벽부터 밤까지,<br />다섯 가지 수련</> : '수련'}</h2>
          <Link className="more" href="/practice">수련 모두 보기</Link>
        </div>
      </div>
      <ul className="panels">
        {items.map((p, i) => (
          <li key={p.slug}>
            <Link href={p.href}>
              <Sky scene={SCENES[i % SCENES.length]!} tall />
              <b>{p.name}</b>
              {p.introExcerpt && <span className="ex">{p.introExcerpt}</span>}
              <span className="sr"> 수련 안내</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
