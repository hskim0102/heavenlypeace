'use client'

import { useEffect, useRef, useState } from 'react'
import { Sky } from '@/components/site/Sky'

/** 사진 위에 천천히 흐르는 구름 영상을 겹친다. 동작 줄이기나 데이터 절약을 켰으면 사진만 보인다. */
export function FlowSky() {
  const ref = useRef<HTMLVideoElement>(null)
  const [src, setSrc] = useState<string>()
  const [ready, setReady] = useState(false)
  const [still, setStill] = useState(false)

  useEffect(() => {
    const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
    const mq = matchMedia('(prefers-reduced-motion: reduce)')
    const pick = () => setSrc(mq.matches || saving ? undefined : `/sky/flow-${matchMedia('(max-width: 767px)').matches ? 'm' : 'd'}.mp4`)
    // 글자와 사진이 먼저 뜬 뒤에 영상을 받는다
    const timer = setTimeout(pick, 300)
    mq.addEventListener('change', pick)
    return () => { clearTimeout(timer); mq.removeEventListener('change', pick) }
  }, [])

  // 멈췄거나 화면 밖에 있으면 재생하지 않는다
  useEffect(() => {
    const video = ref.current
    if (!video) return
    const seen = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting && !still) void video.play().catch(() => {})
      else video.pause()
    })
    seen.observe(video)
    return () => seen.disconnect()
  }, [src, still])

  return (
    <>
      <div className="flow">
        <Sky scene="day" eager />
        {src && <video key={src} ref={ref} src={src} className={ready ? 'on' : undefined} muted loop playsInline disablePictureInPicture tabIndex={-1} aria-hidden="true" onPlaying={() => setReady(true)} />}
      </div>
      {src && ready && (
        <button type="button" className="still" onClick={() => setStill(!still)}>
          <span className={still ? 'play' : 'pause'} aria-hidden="true" />
          <span className="sr">{still ? '구름 움직이기' : '구름 멈추기'}</span>
        </button>
      )}
    </>
  )
}
