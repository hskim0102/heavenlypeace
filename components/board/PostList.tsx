import Link from 'next/link'
import type { PostRow } from '@/lib/contracts'
import { DateText } from '@/components/ui/DateText'
import { Icon } from '@/components/ui/Icon'
import s from './board.module.css'

export function PostList({ posts, showBoard, byAuthor }: { posts: PostRow[]; showBoard?: boolean; byAuthor?: boolean }) {
  return (
    <ul className={showBoard ? `${s.list} ${s.withboard}` : byAuthor ? `${s.list} ${s.byauthor}` : s.list}>
      {posts.map((p) => (
        <li key={p.id}>
          {showBoard && <span className={s.b}>{p.boardName}</span>}
          {byAuthor && <b>{p.authorName}</b>}
          <span className={s.t}>
            {p.prefix && <span className={s.pre}>{p.prefix}</span>}
            <Link href={p.href}>{p.title}</Link>
            {p.photoCount > 0 && <Icon className={s.ico} name="photo" label={`사진 ${p.photoCount}장`} />}
            {p.hasVideo && <Icon className={s.ico} name="video" label="영상 있음" />}
            {p.hasAttachment && <Icon className={s.ico} name="clip" label="첨부 있음" />}
            {!!p.commentCount && <span className={s.c}><span className="sr">댓글 </span>{p.commentCount}<span className="sr">개</span></span>}
            {p.isNew && <span className={s.new}><i className="dot" />새 글</span>}
          </span>
          {!byAuthor && p.authorName && <span className={s.m}>{p.authorName}</span>}
          <DateText value={p.createdAt} className={`${s.m} ${s.when}`} />
          {p.excerpt && <p className={s.ex}>{p.excerpt}</p>}
        </li>
      ))}
    </ul>
  )
}

export function PinnedList({ posts, label = '고정' }: { posts: PostRow[]; label?: string }) {
  if (!posts.length) return null
  return (
    <ul className={s.pinned}>
      {posts.map((p) => (
        <li key={p.id}><b>{label}</b><span className={s.t}><Link href={p.href}>{p.title}</Link></span><DateText value={p.createdAt} className={s.m} /></li>
      ))}
    </ul>
  )
}
