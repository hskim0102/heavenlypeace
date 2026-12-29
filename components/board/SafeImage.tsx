'use client'

import { useState } from 'react'
import type { ImageRef } from '@/lib/contracts'
import s from './board.module.css'

/** 권한을 확인하는 주소라 next/image의 최적화를 거치지 않는다. 불러오지 못하면 글로 알린다. */
export function SafeImage({ image, lazy }: { image: ImageRef; lazy?: boolean }) {
  const [bad, setBad] = useState(false)
  if (bad) return <span className={s.broken}>사진을 불러오지 못했습니다</span>
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={image.src} width={image.width} height={image.height} alt={image.alt} loading={lazy ? 'lazy' : undefined} decoding="async"
      onError={() => setBad(true)}
      // 화면 연결 전에 이미 실패한 경우
      ref={(el) => { if (el?.complete && el.naturalWidth === 0 && el.currentSrc) setBad(true) }} />
  )
}
