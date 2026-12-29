import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { LoginForm } from '@/components/form/AuthForms'
import { AuthLayout } from '@/components/form/AuthLayout'
import { str, type Search } from '@/components/ui/params'
import { getLoginPage } from '@/lib/session/queries'

export const metadata: Metadata = { title: '로그인', robots: { index: false } }

export default async function Page({ searchParams }: { searchParams: Search }) {
  const data = await getLoginPage(str((await searchParams).next))
  if (data.redirectTo) redirect(data.redirectTo)
  return <AuthLayout title="로그인" lead="나눔마당과 교인 글은 로그인한 뒤에 볼 수 있습니다." form={<LoginForm next={data.next} fromMemberPage={data.fromMemberPage} />} />
}
