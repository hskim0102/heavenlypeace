import Link from 'next/link'
import type { ChurchInfo, MenuGroup, Role } from '@/lib/contracts'
import { Mark } from './SiteHeader'

/** 전체 메뉴를 겸한다. JavaScript가 꺼져 위쪽 펼침 메뉴가 열리지 않아도 여기에서 갈 수 있다. */
export function SiteFooter({ church, role, menu }: { church: ChurchInfo; role: Role; menu: MenuGroup[] }) {
  return (
    <footer className="foot-site">
      <div className="wrap">
        <nav aria-label="전체 메뉴">
          {menu.map((g) => (
            <div key={g.key}>
              <h2><Link href={g.href}>{g.label}</Link></h2>
              {g.items.length > 0
                ? <ul>{g.items.map((i) => <li key={i.href}><Link href={i.href}>{i.label}</Link></li>)}</ul>
                : g.membersOnly && <p>{role === 'pending' ? '승인된 뒤에 볼 수 있습니다' : '교인만 볼 수 있습니다'}</p>}
            </div>
          ))}
        </nav>
        <div className="base">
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
            <li><Link href="/privacy">개인정보 처리방침</Link></li>
            {role === 'guest' && <li><Link href="/login">로그인</Link></li>}
          </ul>
        </div>
      </div>
    </footer>
  )
}
