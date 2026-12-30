import type { Metadata } from 'next'
import { PageTop } from '@/components/site/PageTop'
import { CopyButton } from '@/components/ui/CopyButton'
import { worshipTime } from '@/components/ui/date'
import { Facts } from '@/components/ui/Facts'
import { ProseOrWait } from '@/components/ui/ProseOrWait'
import { getViewer } from '@/lib/session/queries'
import { getWorship } from '@/lib/site/queries'

export const metadata: Metadata = { title: '예배와 오시는 길' }

export default async function Page() {
  const [{ worship, church, welcomeHtml }, viewer] = await Promise.all([getWorship(), getViewer()])
  const edit = viewer.role === 'admin' ? '/admin/settings' : undefined
  const tel = church.phone && `tel:${church.phone.replace(/[^\d+]/g, '')}`
  return (
    <>
      <PageTop title="예배와 오시는 길" scene="dawn" />
      <div className="wrap pad"><div className="narrow" style={{ display: 'grid', gap: 56 }}>
        <section aria-labelledby="h-when">
          <h2 className="h2" id="h-when" style={{ marginBottom: 12 }}>예배 시간</h2>
          <Facts editHref={edit} items={worship.length
            ? worship.map((w) => ({ label: w.name, value: (worshipTime(w) || w.place) && <>{worshipTime(w)}{w.place && <small>{w.place}</small>}</>, wait: '준비 중입니다.' }))
            : [{ label: '예배', wait: '예배 시간은 준비 중입니다.' }]} />
        </section>
        <section aria-labelledby="h-where">
          <h2 className="h2" id="h-where" style={{ marginBottom: 12 }}>오시는 길</h2>
          <Facts editHref={edit} items={[
            { label: '주소', value: church.address, wait: '오시는 길은 준비 중입니다.' },
            { label: '연락처', value: (church.phone || church.email) && <>{tel && <a href={tel}>{church.phone}</a>}{church.phone && church.email && <br />}{church.email && <a href={`mailto:${church.email}`}>{church.email}</a>}</>, wait: '연락처는 준비 중입니다.' },
          ]} />
          <div className="acts" style={{ marginTop: 24 }}>
            {church.mapUrl && <a className="btn" href={church.mapUrl} target="_blank" rel="noreferrer">지도 열기<span className="sr"> (새 창)</span></a>}
            {tel && <a className="btn line" href={tel}>전화 걸기</a>}
            {church.address && <CopyButton text={church.address} label="주소 복사" />}
          </div>
        </section>
        <section aria-labelledby="welcome">
          <h2 className="h2" id="welcome" style={{ marginBottom: 12 }}>처음 오신 분께</h2>
          <ProseOrWait html={welcomeHtml} wait="처음 오신 분을 위한 안내는 준비 중입니다." editHref={edit} />
        </section>
      </div></div>
    </>
  )
}
