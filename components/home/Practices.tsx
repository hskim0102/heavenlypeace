import Link from 'next/link'
import type { PracticeItem } from '@/lib/contracts'

/** 큰 낱말이 스크롤을 따라 차례로 짙어진다. 움직임은 motion.css에 있다. */
export function Practices({ items }: { items: PracticeItem[] }) {
  return (
    <section className={items.length === 5 ? 'practice five' : 'practice'} aria-labelledby="h-practice">
      <div className="wrap">
        <div className="intro"><h2 id="h-practice">{items.length === 5 ? '다섯 가지 수련' : '수련'}</h2><p>수련을 누르면 안내를 볼 수 있습니다.</p></div>
        <ul>{items.map((p) => <li key={p.slug}><Link href={p.href}><b>{p.name}</b><span className="sr"> 수련 안내</span></Link></li>)}</ul>
      </div>
    </section>
  )
}
