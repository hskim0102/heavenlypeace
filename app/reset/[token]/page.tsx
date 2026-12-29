import type { Metadata } from 'next'
import { ResetForm } from '@/components/form/AuthForms'
import { AuthLayout } from '@/components/form/AuthLayout'
import { getResetPage } from '@/lib/session/queries'

export const metadata: Metadata = { title: '새 비밀번호 정하기', robots: { index: false } }

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const { usable } = await getResetPage(token)
  return <AuthLayout title="새 비밀번호 정하기" form={<ResetForm token={token} usable={usable} />} />
}
