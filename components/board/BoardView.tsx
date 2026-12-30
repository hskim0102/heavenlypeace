import Link from 'next/link'
import type { BoardPage, Role } from '@/lib/contracts'
import { PageTop } from '@/components/site/PageTop'
import { boardScene } from '@/components/site/scenes'
import { EmptyState } from '@/components/ui/EmptyState'
import { Pager } from '@/components/ui/Pager'
import { ProseOrWait } from '@/components/ui/ProseOrWait'
import { AlbumGrid } from './AlbumGrid'
import { BoardNav } from './BoardNav'
import { GROUP } from './groups'
import { PinnedList, PostList } from './PostList'
import s from './board.module.css'

export function BoardView({ data, role }: { data: BoardPage; role: Role }) {
  const { board, siblings } = data
  const base = `/board/${board.slug}`
  const group = GROUP[board.group]
  const nanum = board.group === 'nanum'
  return (
    <>
      <PageTop title={board.name} group={group.label} scene={boardScene(board.group, board.slug)}
        action={data.canRead && data.canWrite ? <Link className="btn" href={`${base}/write`}>글쓰기</Link> : undefined} />
      <div className="wrap cols two">
        <BoardNav boards={siblings} current={base} home={group.home} label={`${group.label} 게시판`} />
        <div>
          {(board.introHtml || !nanum) && (
            <section className={s.intro} aria-label="소개">
              <ProseOrWait html={board.introHtml} wait="소개글은 준비 중입니다." editHref={role === 'admin' ? `/admin/boards/${board.slug}` : undefined} />
            </section>
          )}
          {data.canRead ? <Posts data={data} role={role} base={base} /> : (
            <>
              <p className="notebox">{data.need === 'login' ? '이곳의 글은 교인만 볼 수 있습니다. 교인이시면 로그인해 주세요.' : '이곳의 글은 승인된 뒤에 볼 수 있습니다.'}</p>
              {data.need === 'login' && <p style={{ marginTop: 20 }}><Link className="btn" href={`/login?next=${encodeURIComponent(base)}`}>로그인</Link></p>}
            </>
          )}
        </div>
      </div>
    </>
  )
}

function emptyText({ board, query, prefix, year, canWrite }: Extract<BoardPage, { canRead: true }>) {
  if (query) return `“${query}”에 맞는 글이 없습니다. 다른 말로 찾아 보세요.`
  if (board.layout === 'yearly' && year) return `${year}년에 올라온 글이 없습니다.`
  if (prefix) return '이 말머리로 올라온 글이 없습니다.'
  if (!canWrite) return '아직 올라온 글이 없습니다.'
  if (board.layout === 'album') return '아직 올라온 사진이 없습니다. 첫 사진을 올려 주세요.'
  return '아직 올라온 글이 없습니다. 첫 글을 남겨 주세요.'
}

function Posts({ data, role, base }: { data: Extract<BoardPage, { canRead: true }>; role: Role; base: string }) {
  const { board, posts, prefix, query, years } = data
  const yearly = board.layout === 'yearly'
  const year = yearly ? data.year : undefined
  const member = role !== 'guest' && role !== 'pending'
  const withPrefix = (p?: string) => {
    const q = new URLSearchParams()
    if (p) q.set('prefix', p)
    if (query) q.set('q', query)
    return q.size ? `${base}?${q}` : base
  }
  return (
    <>
      <PinnedList posts={data.pinned} label={board.slug === 'notice' ? '공지' : '고정'} />
      <div className={s.bar}>
        {board.prefixes.length > 0 && (
          <nav className={s.tabs} aria-label="말머리">
            <Link href={withPrefix()} aria-current={!prefix ? 'true' : undefined}>전체</Link>
            {board.prefixes.map((p) => <Link key={p} href={withPrefix(p)} aria-current={p === prefix ? 'true' : undefined}>{p}</Link>)}
          </nav>
        )}
        {yearly && years.length > 0 && (
          <nav className={s.tabs} aria-label="연도">
            {years.map((y) => <Link key={y} href={`${base}?year=${y}`} aria-current={y === year ? 'true' : undefined}>{y}년</Link>)}
          </nav>
        )}
        <form className={s.search} role="search" action={base} key={query}>
          {prefix && <input type="hidden" name="prefix" value={prefix} />}
          {year && <input type="hidden" name="year" value={year} />}
          <label className="sr" htmlFor="board-q">{board.name} 글 검색</label>
          <input id="board-q" type="search" name="q" defaultValue={query} placeholder={member ? '제목, 내용, 글쓴이' : '제목, 내용'} />
          <button>검색</button>
        </form>
      </div>
      {query && <p className={s.found}>“{query}” 검색 결과 <Link className="txt" href={year ? `${base}?year=${year}` : base}>전체 글 보기</Link></p>}
      {posts.items.length === 0 ? (
        <EmptyState text={emptyText(data)}>
          {data.canWrite && !query && !prefix && <Link className="btn line sm" href={`${base}/write`}>글쓰기</Link>}
        </EmptyState>
      ) : board.layout === 'album' ? <AlbumGrid posts={posts.items} /> : <PostList posts={posts.items} byAuthor={yearly} />}
      <Pager page={posts.page} totalPages={posts.totalPages} base={base} params={{ prefix, q: query, year: year ? String(year) : undefined }} />
    </>
  )
}
