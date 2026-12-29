import Link from 'next/link'
import type { PostRow } from '@/lib/contracts'
import { DateText } from '@/components/ui/DateText'
import { SafeImage } from './SafeImage'
import { VideoSky } from './VideoSky'
import s from './board.module.css'

export function AlbumGrid({ posts }: { posts: PostRow[] }) {
  return (
    <ul className={s.album}>
      {posts.map((p) => (
        <li key={p.id}>
          <div className={s.pic}>
            {p.thumb ? <SafeImage image={{ ...p.thumb, alt: '' }} lazy /> : <div className={s.video}>{p.hasVideo && <VideoSky />}</div>}
            {p.thumb && p.hasVideo && <span className={`${s.tag} ${s.left}`}>영상 포함</span>}
            {p.photoCount > 1 && <span className={s.tag}>{p.photoCount}장</span>}
          </div>
          <h2 className={s.t}><Link href={p.href}>{p.title}</Link></h2>
          <p>{p.authorName && <>{p.authorName}, </>}<DateText value={p.createdAt} /></p>
        </li>
      ))}
    </ul>
  )
}
