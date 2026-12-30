import type { Metadata } from 'next'
import { PhotoGallery } from '@/components/board/PhotoGallery'
import { PageTop } from '@/components/site/PageTop'
import { Tile } from '@/components/site/Tile'
import { ProseOrWait } from '@/components/ui/ProseOrWait'
import { getViewer } from '@/lib/session/queries'
import { getAbout } from '@/lib/site/queries'

export const metadata: Metadata = { title: '교회 소개' }

export default async function Page() {
  const [data, viewer] = await Promise.all([getAbout(), getViewer()])
  const edit = viewer.role === 'admin' ? '/admin/settings' : undefined
  return (
    <>
      <PageTop title="교회 소개" scene="morning" />
      <div className="wrap pad"><div className="narrow">
        <section aria-label="소개글"><ProseOrWait html={data.introHtml} wait="교회 소개는 준비 중입니다." editHref={edit} /></section>
        <section aria-labelledby="h-pastor" style={{ marginTop: 56 }}>
          <h2 className="h2" id="h-pastor" style={{ marginBottom: 12 }}>{data.pastorName ? `담임목사 ${data.pastorName}` : '담임목사 인사말'}</h2>
          <ProseOrWait html={data.pastorGreetingHtml} wait="인사말은 준비 중입니다." editHref={edit} />
        </section>
        <PhotoGallery photos={data.photos} />
      </div>
        <ul className="tiles three" style={{ marginTop: 80 }}>
          <Tile href="/worship" title="예배와 오시는 길" scene="dawn" />
          <Tile href="/practice" title="다섯 가지 수련" scene="day" />
          <Tile href="/board/nemo" title="하늘평화는 네모다" scene="dusk" />
        </ul>
      </div>
    </>
  )
}
