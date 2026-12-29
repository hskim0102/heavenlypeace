import type { Metadata } from 'next'
import Link from 'next/link'
import { PageTop } from '@/components/site/PageTop'
import { getPractices } from '@/lib/site/queries'
import s from './practice.module.css'

export const metadata: Metadata = { title: '다섯 가지 수련' }

export default async function Page() {
  const items = await getPractices()
  const none = items.every((p) => !p.introExcerpt)
  return (
    <>
      <PageTop title="다섯 가지 수련" />
      <div className="wrap pad">
        {none && <p className="wait" style={{ marginBottom: 24 }}>수련 소개는 준비 중입니다.</p>}
        <ul className={s.list}>
          {items.map((p) => (
            <li key={p.slug}><h2><Link href={p.href}>{p.name}</Link></h2>{p.introExcerpt && <p>{p.introExcerpt}</p>}</li>
          ))}
        </ul>
      </div>
    </>
  )
}
