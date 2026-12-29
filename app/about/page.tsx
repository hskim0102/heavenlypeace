import type { Metadata } from 'next'
import Link from 'next/link'
import { PhotoGallery } from '@/components/board/PhotoGallery'
import { PageTop } from '@/components/site/PageTop'
import { ProseOrWait } from '@/components/ui/ProseOrWait'
import { getViewer } from '@/lib/session/queries'
import { getAbout } from '@/lib/site/queries'

export const metadata: Metadata = { title: '교회 소개' }

export default async function Page() {
  const [data, viewer] = await Promise.all([getAbout(), getViewer()])
  const edit = viewer.role === 'admin' ? '/admin/settings' : undefined
  return (
    <>
      <PageTop title="교회 소개" narrow />
      <div className="wrap pad"><div className="narrow">
        <section aria-label="소개글"><ProseOrWait html={data.introHtml} wait="교회 소개는 준비 중입니다." editHref={edit} /></section>
        <section aria-labelledby="h-pastor" style={{ marginTop: 56 }}>
          <h2 className="h2" id="h-pastor" style={{ marginBottom: 12 }}>{data.pastorName ? `담임목사 ${data.pastorName}` : '담임목사 인사말'}</h2>
          <ProseOrWait html={data.pastorGreetingHtml} wait="인사말은 준비 중입니다." editHref={edit} />
        </section>
        <PhotoGallery photos={data.photos} />
        <p style={{ marginTop: 56 }}><Link className="btn" href="/worship">예배와 오시는 길</Link></p>
      </div></div>
    </>
  )
}
