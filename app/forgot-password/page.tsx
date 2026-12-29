import type { Metadata } from 'next'
import Link from 'next/link'
import { AuthLayout } from '@/components/form/AuthLayout'
import { ContactLine } from '@/components/ui/ContactLine'
import { getChrome } from '@/lib/site/queries'

export const metadata: Metadata = { title: '비밀번호 재설정 안내', robots: { index: false } }

export default async function Page() {
  const { church } = await getChrome()
  return (
    <AuthLayout title="비밀번호를 잊으셨나요" lead="교회 관리자에게 연락해 주세요. 본인인지 확인한 뒤 새 비밀번호를 정할 수 있는 링크를 드립니다.">
      <div style={{ marginTop: 20 }}><ContactLine church={church} /></div>
      <p style={{ marginTop: 28 }}><Link className="btn line" href="/login">로그인으로</Link></p>
    </AuthLayout>
  )
}
