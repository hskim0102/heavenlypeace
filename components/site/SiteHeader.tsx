import Link from 'next/link'
import type { ChurchInfo, MenuGroup, Viewer } from '@/lib/contracts'
import { MainNav } from './MainNav'
import { MenuDialog } from './MenuDialog'

export function SiteHeader({ viewer, menu, church }: { viewer: Viewer; menu: MenuGroup[]; church: ChurchInfo }) {
  const guest = viewer.role === 'guest'
  return (
    <header className="head">
      <div className="wrap">
        <Mark church={church} />
        <MainNav menu={menu} />
        <div className="account">
          {guest && <Link href="/login">로그인</Link>}
          {viewer.role === 'pending' && <Link href="/pending">승인 대기 중</Link>}
          {viewer.role === 'admin' && <Link href="/admin">관리</Link>}
          {!guest && viewer.role !== 'pending' && <Link href="/me">내 정보</Link>}
        </div>
        <MenuDialog menu={menu} viewer={{ role: viewer.role }} />
      </div>
    </header>
  )
}

export function Mark({ church }: { church: ChurchInfo }) {
  return (
    <Link className="mark" href="/">
      {church.logo
        // eslint-disable-next-line @next/next/no-img-element -- 권한을 확인하는 파일 주소라 최적화를 거치지 않는다
        ? <img src={church.logo.src} width={church.logo.width} height={church.logo.height} alt={church.name} />
        : church.name}
    </Link>
  )
}
