'use client'

import { useState } from 'react'
import { VideoSky } from './VideoSky'
import s from './board.module.css'

/** 눌러야 유튜브를 불러온다. */
export function YouTubeBox({ id, title }: { id: string; title: string }) {
  const [on, setOn] = useState(false)
  return (
    <div className={s.videobox}>
      {on
        ? <iframe className={s.frame} src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0`} title={`영상: ${title}`} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" ref={(el) => el?.focus()} />
        : <button type="button" className={s.video} onClick={() => setOn(true)}><VideoSky word="영상 보기" /></button>}
      <p className={s.note}>누르면 유튜브에서 영상을 불러옵니다. <a className="txt" href={`https://www.youtube.com/watch?v=${encodeURIComponent(id)}`} target="_blank" rel="noreferrer">유튜브에서 보기<span className="sr"> (새 창)</span></a></p>
    </div>
  )
}
