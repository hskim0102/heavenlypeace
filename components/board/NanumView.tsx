import Link from 'next/link'
import type { NanumData } from '@/lib/contracts'
import { PageTop } from '@/components/site/PageTop'
import { dayParts } from '@/components/ui/date'
import { EmptyState } from '@/components/ui/EmptyState'
import { BoardNav } from './BoardNav'
import { GROUP } from './groups'
import { PinnedList, PostList } from './PostList'
import { WriteMenu } from './WriteMenu'
import s from './board.module.css'

export function NanumView({ data }: { data: NanumData }) {
  return (
    <>
      <PageTop title="나눔마당" action={<WriteMenu boards={data.writableBoards} />} />
      <div className="wrap cols">
        <BoardNav boards={data.boards} current="/nanum" home={GROUP.nanum.home} label="나눔마당 게시판" />
        <div>
          <section aria-label="공지">
            {data.notices.length ? <PinnedList posts={data.notices} label="공지" /> : <p className="wait">새 공지가 없습니다.</p>}
            <p className={s.all}><Link className="more" href="/board/notice">공지 전체 보기</Link></p>
          </section>
          <div className={s.bar}><h2 className="h2">새로 올라온 글</h2></div>
          {data.latest.length ? <PostList posts={data.latest} showBoard /> : <EmptyState text="아직 올라온 글이 없습니다. 첫 글을 남겨 주세요." />}
        </div>
        <aside className={s.side} aria-label="일정과 많이 본 글">
          <section>
            <h2>다가오는 일정</h2>
            {data.events.length ? (
              <ul>{data.events.map((e) => {
                const d = dayParts(e.startDate)
                return <li key={e.id}><Link className={s.cal} href={e.href}><time dateTime={e.startDate}>{d.month}월 {d.date}일 {d.weekday}</time><span className={s.st}>{e.title}</span></Link></li>
              })}</ul>
            ) : <p>다가오는 일정이 없습니다.</p>}
            <Link className="more" href="/events">달력으로 보기</Link>
          </section>
          <section>
            <h2>최근 30일간 많이 본 글</h2>
            {data.popular.length
              ? <ul>{data.popular.map((p) => <li key={p.id}><Link href={p.href}><span className={s.st}>{p.title}</span><small>{p.boardName}</small></Link></li>)}</ul>
              : <p>최근 30일 안에 올라온 글이 없습니다.</p>}
          </section>
        </aside>
      </div>
    </>
  )
}
