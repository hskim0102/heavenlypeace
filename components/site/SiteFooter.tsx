import Link from 'next/link'
import type { ChurchInfo, MenuGroup, Role } from '@/lib/contracts'
import { Mark } from './SiteHeader'

export function SiteFooter({ church, role, menu }: { church: ChurchInfo; role: Role; menu: MenuGroup[] }) {
  return (
    <footer className="foot-site">
      <div className="wrap">
        <div>
          <Mark church={church} />
          {(church.address || church.phone || church.email) && (
            <address>
              {church.address && <span>{church.address}</span>}{' '}
              {church.phone && <a href={`tel:${church.phone.replace(/[^\d+]/g, '')}`}>{church.phone}</a>}{' '}
              {church.email && <a href={`mailto:${church.email}`}>{church.email}</a>}
            </address>
          )}
        </div>
        <ul>
          <li><Link href="/about">교회 소개</Link></li>
          <li><Link href="/worship">예배와 오시는 길</Link></li>
          <li><Link href="/privacy">개인정보 처리방침</Link></li>
          {role === 'guest' && <li><Link href="/login">로그인</Link></li>}
        </ul>
      </div>
      {/* JavaScript가 꺼진 브라우저에서는 펼침 메뉴가 열리지 않으므로 같은 메뉴를 여기에 둔다 */}
      <noscript>
        <nav className="wrap" aria-label="전체 메뉴"><ul>{menu.flatMap((g) => (g.items.length ? g.items : [g])).map((i) => <li key={i.href}><a href={i.href}>{i.label}</a></li>)}</ul></nav>
      </noscript>
    </footer>
  )
}
