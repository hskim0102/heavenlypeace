import Link from 'next/link'
import type { HomeData, Role, Worship } from '@/lib/contracts'
import { LIMITS } from '@/lib/contracts'
import { dayParts, longDate, worshipTime } from '@/components/ui/date'
import { Facts } from '@/components/ui/Facts'
import { boardScene } from '@/components/site/scenes'
import { Sky } from '@/components/site/Sky'
import { Tile } from '@/components/site/Tile'
import { ToTop } from '@/components/site/ToTop'
import { FlowSky } from './FlowSky'
import { Poem } from './Poem'
import { Practices } from './Practices'
import { Week } from './Week'

export function HomeView({ data, role }: { data: HomeData; role: Role }) {
  const { hero, poem, church, words, primaryWorship: main } = data
  // 시는 아래에 따로 크게 보이므로 칸에서는 뺀다
  const showPoem = !!poem && poem.stanzas.length > 0
  const cards = words.filter((w) => !(showPoem && w.slug === 'poem'))
  const lines = [hero.line1, hero.line2].filter((l): l is string => !!l)
  return (
    <div className="home">
      <div className="hero">
        <FlowSky />
        <div className="wrap hero-in">
          <h1 className={lines.some((l) => l.length > LIMITS.heroLineMax) ? 'small' : undefined}>
            {lines.length ? lines.map((l, i) => <span key={i}>{l}</span>) : <span>하늘평화교회</span>}
          </h1>
          {hero.intro && <p className="lead">{hero.intro}</p>}
          <Quick data={data} />
        </div>
      </div>

      {data.otherWorship.length > 0 && <OtherWorship items={data.otherWorship} mainPlace={main?.place} />}

      {cards.length > 0 && (
        <section className="word" id="word" aria-labelledby="h-word">
          <div className="wrap">
            <div className="head-row rise">
              <h2 id="h-word">삶으로 이어지는 말씀</h2>
              <p>설교와 시, 신앙의 글을 나눕니다.</p>
            </div>
            <ul className="tiles lead-tile">
              {cards.map(({ slug, name, href, latest }, i) => (
                <Tile key={slug} heading="h3" scene={boardScene('word', slug) ?? 'dawn'} href={latest?.href ?? href} title={latest?.title ?? name} label={latest ? name : '말씀'} thumb={latest?.thumb}>
                  {latest
                    ? <>{i === 0 && latest.excerpt && <p className="ex">{latest.excerpt}</p>}<p className="by"><time dateTime={latest.createdAt}>{longDate(latest.createdAt)}</time></p></>
                    : <p className="by">첫 글을 준비하고 있습니다</p>}
                </Tile>
              ))}
            </ul>
          </div>
        </section>
      )}

      {showPoem && <section className="poem-band" aria-label="시"><div className="wrap"><Poem {...poem} /></div></section>}

      {data.practices.length > 0 && <Practices items={data.practices} words={lines.join(' ') || church.name} />}

      <Week data={data} />

      <section className="visit" id="visit" aria-labelledby="h-visit">
        <div className="wrap">
          <div className="pic">
            {data.photo
              // eslint-disable-next-line @next/next/no-img-element -- 권한을 확인하는 파일 주소라 최적화를 거치지 않는다
              ? <span className="sky"><img src={data.photo.full.src} alt={data.photo.full.alt} loading="lazy" /></span>
              : <Sky scene="morning" />}
          </div>
          <div className="rise">
            <h2 id="h-visit">처음 오시는 길이<br />편안하도록</h2>
            <p className="say">처음이어도, 오랜만이어도 괜찮습니다. 예배와 오시는 길을 미리 살펴보시고 편한 마음으로 오세요.</p>
            <Facts items={church.address || church.phone
              ? [{ label: '주소', value: church.address }, { label: '연락처', value: church.phone && <a href={`tel:${church.phone.replace(/[^\d+]/g, '')}`}>{church.phone}</a> }]
              : [{ label: '오시는 길', wait: '주소와 연락처는 준비 중입니다' }]} />
            <div className="go">
              <Link className="btn" href="/worship#welcome">처음 오신 분 안내</Link>
              {church.mapUrl && <a className="btn line" href={church.mapUrl} target="_blank" rel="noreferrer">지도 열기<span className="sr"> (새 창)</span></a>}
            </div>
          </div>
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

      <Members role={role} />
      <ToTop />
    </div>
  )
}

function Quick({ data }: { data: HomeData }) {
  const main = data.primaryWorship
  // 대표 예배의 요일을 모르면 날짜를 쓰지 않는다. 예배를 아직 넣지 않았으면 다가오는 주일을 보인다
  const day = main ? data.primaryWorshipDate : data.nextSunday
  const when = day && dayParts(day)
  return (
    <ul className="quick">
      <li><Link href="/worship">
        <small>{main ? '대표 예배' : '이번 주일'}</small>
        <b>{when && `${when.month}월 ${when.date}일 `}{main?.name || '주일예배'}</b>
        <span>{[main?.time, main?.place].filter(Boolean).join(', ') || '시간과 장소는 준비 중입니다'}</span>
      </Link></li>
      <li><Link href="/worship#h-where"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s7-6.200 7-11.500a7 7 0 1 0-14 0C5 14.800 12 21 12 21Z" /><circle cx="12" cy="9.500" r="2.500" /></svg><b>오시는 길</b></Link></li>
      <li><Link href="/worship#welcome"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.500S3.500 15.700 3.500 9.600A4.600 4.600 0 0 1 12 7.200a4.600 4.600 0 0 1 8.500 2.400c0 6.100-8.500 10.900-8.500 10.900Z" /></svg><b>처음 오신 분</b></Link></li>
      <li><Link href="/events"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.500" y="5" width="17" height="15.500" rx="3" /><path d="M3.500 10h17M8 3v4M16 3v4" /></svg><b>교회 일정</b></Link></li>
    </ul>
  )
}

function OtherWorship({ items, mainPlace }: { items: Worship[]; mainPlace?: string }) {
  return (
    <section className="sunday" aria-labelledby="h-other">
      <div className="wrap">
        <div className="rise"><h2 id="h-other">함께 모이는<br />다른 예배</h2></div>
        <Facts items={items.map((w) => ({ label: w.name, wait: '준비 중입니다', value: worshipTime(w) && <>{worshipTime(w)}{w.place && w.place !== mainPlace && <small>{w.place}</small>}</> }))} />
      </div>
    </section>
  )
}

function Members({ role }: { role: Role }) {
  const guest = role === 'guest'
  return (
    <section className="members" aria-labelledby="h-members">
      <div className="wrap rise">
        <div>
          <h2 id="h-members">교인이 함께 쓰는 나눔마당</h2>
          <p>{guest ? '교인들이 나누는 글과 사진은 로그인한 교인에게만 보입니다.' : role === 'pending' ? '가입 승인을 기다리고 있습니다. 승인되면 나눔마당을 볼 수 있습니다.' : '새로 올라온 글과 소식을 살펴보세요.'}</p>
        </div>
        <div className="go">
          {guest && <><Link className="btn" href="/login">로그인</Link><Link className="btn line" href="/signup">가입 신청</Link></>}
          {role === 'pending' && <Link className="btn" href="/pending">승인 상태 보기</Link>}
          {!guest && role !== 'pending' && <Link className="btn" href="/nanum">나눔마당 가기</Link>}
        </div>
      </div>
    </section>
  )
}
