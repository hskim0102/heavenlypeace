import Link from 'next/link'
import type { ReactNode } from 'react'
import type { Photo } from '@/lib/contracts'
import type { Scene } from './scenes'
import { Sky } from './Sky'

type Props = { href: string; title: string; scene: Scene; label?: string; thumb?: Photo['thumb']; heading?: 'h2' | 'h3'; children?: ReactNode }

/** 사진 위에 제목을 얹은 칸. 글에 사진이 있으면 그 사진을, 없으면 하늘을 쓴다. */
export function Tile({ href, title, scene, label, thumb, heading: H = 'h2', children }: Props) {
  return (
    <li className="tile">
      {thumb
        // eslint-disable-next-line @next/next/no-img-element -- 권한을 확인하는 파일 주소라 최적화를 거치지 않는다
        ? <span className="sky"><img src={thumb.src} alt="" loading="lazy" /></span>
        : <Sky scene={scene} />}
      {label && <p className="kicker">{label}</p>}
      <H><Link href={href}>{title}</Link></H>
      {children}
    </li>
  )
}
