import Link from 'next/link'
import type { HomeData, Worship } from '@/lib/contracts'
import { LIMITS } from '@/lib/contracts'
import { dayParts, longDate, worshipTime } from '@/components/ui/date'
import { Facts } from '@/components/ui/Facts'
import { Sky } from '@/components/site/Sky'
import { Poem } from './Poem'
import { Practices } from './Practices'

export function HomeView({ data }: { data: HomeData }) {
  const { hero, sermon, poem, events, church, primaryWorship: main } = data
  const lines = [hero.line1, hero.line2].filter((l): l is string => !!l)
  // 대표 예배의 요일을 모르면 날짜를 쓰지 않는다. 예배를 아직 넣지 않았으면 다가오는 주일을 보인다
  const day = main ? data.primaryWorshipDate : data.nextSunday
  const when = day && dayParts(day)
  return (
    <div className="home">
      <div className="hero">
        <Sky scene="day" eager />
        <div className="wrap hero-in">
          <h1 className={lines.some((l) => l.length > LIMITS.heroLineMax) ? 'small' : undefined}>
            {lines.length ? lines.map((l, i) => <span key={i}>{l}</span>) : <span>하늘평화교회</span>}
          </h1>
          {hero.intro && <p className="lead">{hero.intro}</p>}
          <div className="go">
            <Link className="btn white" href="/worship">예배와 오시는 길</Link>
            {sermon && <a className="btn ghost" href="#word">최근 말씀</a>}
          </div>
          <p className="next">
            <small>{main ? '대표 예배' : '이번 주일'}</small>
            <b>{when && `${when.month}월 ${when.date}일 `}{main?.name || '주일예배'}</b>
            {main?.time && <span>{main.time}</span>}
            {main?.place && <span>{main.place}</span>}
            {!main?.time && !main?.place && <span>시간과 장소는 준비 중입니다</span>}
          </p>
        </div>
      </div>

      {data.otherWorship.length > 0 && <OtherWorship items={data.otherWorship} mainPlace={main?.place} />}

      {(sermon || poem) && (
        <section className="word" id="word" aria-label="말씀과 시">
          <div className={sermon && poem ? 'wrap' : 'wrap one'}>
            {sermon && (
              <article className="sermon">
                <h2>생활설교</h2>
                <h3><Link href={sermon.href}>{sermon.title}</Link></h3>
                <p className="by"><time dateTime={sermon.createdAt}>{longDate(sermon.createdAt)}</time></p>
                {sermon.excerpt && <p className="ex">{sermon.excerpt}</p>}
                <Link className="more" href={sermon.href}>이어서 읽기<span className="sr">: {sermon.title}</span></Link>
              </article>
            )}
            {poem && <Poem {...poem} />}
          </div>
        </section>
      )}

      {data.practices.length > 0 && <Practices items={data.practices} />}

      {events.length > 0 && (
        <section className="days" aria-labelledby="h-days">
          <div className="wrap">
            <div><h2 id="h-days">다가오는 일정</h2><Link className="more" href="/events">달력으로 보기</Link></div>
            <ul>
              {events.map((e) => {
                const d = dayParts(e.startDate)
                return (
                  <li key={e.id}><Link href={e.href}>
                    <time dateTime={e.startDate}>{d.month}월 {d.date}일<small>{d.weekday}</small></time>
                    <span className="t">{e.title}</span>
                    {e.place && <span className="p">{e.place}</span>}
                  </Link></li>
                )
              })}
            </ul>
          </div>
        </section>
      )}

      <section className="visit" id="visit" aria-labelledby="h-visit">
        <div className="wrap">
          <div>
            <h2 id="h-visit">처음 오시는 길이<br />편안하도록</h2>
            <p className="say">처음이어도, 오랜만이어도 괜찮습니다. 예배와 오시는 길을 미리 살펴보시고 편한 마음으로 오세요.</p>
            <div className="go">
              <Link className="btn line" href="/worship#welcome">처음 오신 분 안내</Link>
              {church.mapUrl && <a className="btn" href={church.mapUrl} target="_blank" rel="noreferrer">지도 열기<span className="sr"> (새 창)</span></a>}
            </div>
          </div>
          <Facts items={church.address || church.phone
            ? [{ label: '주소', value: church.address }, { label: '연락처', value: church.phone && <a href={`tel:${church.phone.replace(/[^\d+]/g, '')}`}>{church.phone}</a> }]
            : [{ label: '오시는 길', wait: '주소와 연락처는 준비 중입니다' }]} />
        </div>
      </section>

      {hero.verse && (
        <div className="dusk">
          <Sky scene="dusk" />
          <div className="wrap">
            <blockquote>{hero.verse}</blockquote>
            {hero.verseRef && <cite>{hero.verseRef}</cite>}
          </div>
        </div>
      )}
    </div>
  )
}

function OtherWorship({ items, mainPlace }: { items: Worship[]; mainPlace?: string }) {
  return (
    <section className="sunday" aria-labelledby="h-other">
      <div className="wrap">
        <div><h2 id="h-other">함께 모이는<br />다른 예배</h2></div>
        <Facts items={items.map((w) => ({ label: w.name, wait: '준비 중입니다', value: worshipTime(w) && <>{worshipTime(w)}{w.place && w.place !== mainPlace && <small>{w.place}</small>}</> }))} />
      </div>
    </section>
  )
}
