import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { AuthLayout } from '@/components/form/AuthLayout'
import { LogoutButton } from '@/components/site/LogoutButton'
import { ContactLine } from '@/components/ui/ContactLine'
import { getChrome } from '@/lib/site/queries'

export const metadata: Metadata = { title: '승인 대기', robots: { index: false } }

export default async function Page() {
  const { viewer, church } = await getChrome()
  if (viewer.role === 'guest') redirect('/login')
  if (viewer.role !== 'pending') redirect('/nanum')
  return (
    <AuthLayout title="승인을 기다리고 있습니다" lead="관리자가 확인하면 나눔마당을 이용하실 수 있습니다. 승인 알림은 따로 보내지 않으니, 나중에 다시 들어와 확인해 주세요.">
      <div style={{ marginTop: 20 }}><ContactLine church={church} /></div>
      <div className="acts" style={{ marginTop: 28 }}><Link className="btn" href="/">첫 화면으로</Link><Link className="btn line" href="/board/sermon">생활설교 읽기</Link><LogoutButton /></div>
    </AuthLayout>
  )
}
