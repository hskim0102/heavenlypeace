import Link from 'next/link'
import type { PostDetail } from '@/lib/contracts'
import { DateText } from '@/components/ui/DateText'
import { fileSize } from '@/components/ui/date'
import { Icon } from '@/components/ui/Icon'
import { Prose } from '@/components/ui/Prose'
import { Comments } from './Comments'
import { DeletePost } from './DeletePost'
import { PhotoGallery } from './PhotoGallery'
import { TextSize } from './TextSize'
import { ViewRecorder } from './ViewRecorder'
import { YouTubeBox } from './YouTubeBox'
import s from './board.module.css'

export function PostView({ post }: { post: PostDetail }) {
  const { board } = post
  const back = post.year ? `${board.href}?year=${post.year}` : board.href
  return (
    <>
      <div className="top short" />
      <div className={`reading-progress ${s.progress}`} aria-hidden="true" />
      <div className="wrap pad">
        <article className={`narrow ${s.post}`}>
          <Link className={s.crumb} href={back}>{board.name}{post.year ? ` ${post.year}년` : ''}</Link>
          <h1>{post.prefix && <span className={s.pre}>{post.prefix}</span>}{post.title}</h1>
          <div className={s.meta}>
            {post.authorName && <b>{post.authorName}</b>}
            <DateText value={post.createdAt} format="full" />
            {post.editedAt && <span>고침 <DateText value={post.editedAt} /></span>}
            <span>조회 {post.viewCount.toLocaleString('ko-KR')}</span>
            <TextSize />
          </div>
          {post.youtubeId && <YouTubeBox id={post.youtubeId} title={post.title} />}
          {post.stanzas?.length
            ? <div className={s.stanzas}>{post.stanzas.map((st, i) => <p key={i}>{st.map((l, j) => <span key={j}>{l}</span>)}</p>)}</div>
            : <Prose html={post.bodyHtml} />}
          <PhotoGallery photos={post.photos} />
          {post.files.length > 0 && (
            <section aria-label="첨부 파일">
              <ul className={s.files}>
                {post.files.map((f) => (
                  <li key={f.id}><a href={f.href} download={f.name}><Icon className={s.ico} name="clip" /><span>{f.name}</span><small>{fileSize(f.size)}</small></a></li>
                ))}
              </ul>
            </section>
          )}
          {(post.canEdit || post.canDelete) && (
            <div className={s.own}>
              {post.canEdit && <Link className="txt" href={`${board.href}/${post.id}/edit`}>고치기</Link>}
              {post.canDelete && <DeletePost id={post.id} />}
            </div>
          )}
          {post.comments && <Comments postId={post.id} comments={post.comments} canComment={post.canComment} />}
          <nav className={s.near} aria-label="앞뒤 글">
            {(post.next || post.prev) && (
              <ul>
                {post.next && <li><Link href={post.next.href}><span>다음 글</span><span>{post.next.title}</span></Link></li>}
                {post.prev && <li><Link href={post.prev.href}><span>이전 글</span><span>{post.prev.title}</span></Link></li>}
              </ul>
            )}
            <Link className={`btn line ${s.back}`} href={back}>목록으로</Link>
          </nav>
        </article>
      </div>
      <ViewRecorder id={post.id} />
    </>
  )
}
