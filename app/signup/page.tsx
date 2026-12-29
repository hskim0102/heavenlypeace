import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { SignupForm } from '@/components/form/AuthForms'
import { AuthLayout } from '@/components/form/AuthLayout'
import { getSignupPage } from '@/lib/session/queries'

export const metadata: Metadata = { title: '가입 신청', robots: { index: false } }

export default async function Page() {
  const data = await getSignupPage()
  if (data.redirectTo) redirect(data.redirectTo)
  if (!data.signupOpen) {
    return (
      <AuthLayout title="가입 신청" lead="가입 신청은 준비 중입니다.">
        <p style={{ marginTop: 28 }}><Link className="btn line" href="/">첫 화면으로</Link></p>
      </AuthLayout>
    )
  }
  return <AuthLayout title="가입 신청" lead="하늘평화교회 교인을 위한 공간입니다. 신청하시면 관리자가 확인한 뒤 승인합니다." form={<SignupForm consentText={data.consentText} />} />
}
