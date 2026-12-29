import type { Metadata } from 'next'
import { PageTop } from '@/components/site/PageTop'
import { DateText } from '@/components/ui/DateText'
import { ProseOrWait } from '@/components/ui/ProseOrWait'
import { getViewer } from '@/lib/session/queries'
import { getPrivacy } from '@/lib/site/queries'

export const metadata: Metadata = { title: '개인정보 처리방침' }

export default async function Page() {
  const [data, viewer] = await Promise.all([getPrivacy(), getViewer()])
  return (
    <>
      <PageTop title="개인정보 처리방침" narrow />
      <div className="wrap pad"><div className="narrow">
        <ProseOrWait html={data.html} wait="개인정보 처리방침은 준비 중입니다." editHref={viewer.role === 'admin' ? '/admin/settings' : undefined} />
        {data.html && data.updatedAt && <p className="wait" style={{ marginTop: 40 }}>마지막으로 고친 날: <DateText value={data.updatedAt} format="day" /></p>}
      </div></div>
    </>
  )
}
