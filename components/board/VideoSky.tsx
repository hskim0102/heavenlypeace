import s from './board.module.css'

/** 영상 칸의 하늘. 유튜브 미리보기 그림은 쓰지 않는다. */
export function VideoSky({ word = '영상' }: { word?: string }) {
  return (
    <>
      <picture>
        <source type="image/avif" srcSet="/sky/day-lg.avif" />
        <img src="/sky/day-lg.webp" alt="" width={2560} height={1600} loading="lazy" />
      </picture>
      <span className={s.play} />
      <span className={s.word}>{word}</span>
    </>
  )
}
