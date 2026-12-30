import type { Metadata } from 'next'
import Link from 'next/link'
import { PageTop } from '@/components/site/PageTop'
import { boardScene } from '@/components/site/scenes'
import { Sky } from '@/components/site/Sky'
import { getPractices } from '@/lib/site/queries'
import s from './practice.module.css'

export const metadata: Metadata = { title: '다섯 가지 수련' }

export default async function Page() {
  const items = await getPractices()
  const none = items.every((p) => !p.introExcerpt)
  return (
    <>
      <PageTop title="다섯 가지 수련" group="수련" scene="day" />
      <div className="wrap pad">
        {none && <p className="wait" style={{ marginBottom: 24 }}>수련 소개는 준비 중입니다.</p>}
        <ul className={s.list}>
          {items.map((p) => (
            <li key={p.slug} className="rise">
              <div className={s.pic}><Sky scene={boardScene('practice', p.slug) ?? 'day'} /></div>
              <div><h2><Link href={p.href}>{p.name}</Link></h2>{p.introExcerpt && <p>{p.introExcerpt}</p>}<span className="more" aria-hidden="true">자세히 보기</span></div>
            </li>
          ))}
        </ul>
      </div>
    </>
  )
}
