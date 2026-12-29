import type { Metadata } from 'next'
import { NameForm, PasswordForm } from '@/components/form/AuthForms'
import { LogoutButton } from '@/components/site/LogoutButton'
import { PageTop } from '@/components/site/PageTop'
import { Facts } from '@/components/ui/Facts'
import { Notice } from '@/components/ui/Notice'
import { ROLE } from '@/components/ui/roles'
import { resolveAccess } from '@/lib/session/access'
import { getMyInfo } from '@/lib/session/queries'

export const metadata: Metadata = { title: '내 정보', robots: { index: false } }

export default async function Page() {
  const r = resolveAccess(await getMyInfo(), '/me')
  if (r.access !== 'ok') return <Notice title="볼 수 없는 화면입니다" href="/" action="첫 화면으로" />
  const me = r.data
  return (
    <>
      <PageTop title="내 정보" />
      <div className="wrap pad"><div style={{ maxWidth: 520, display: 'grid', gap: 56 }}>
        <section aria-label="계정"><Facts items={[{ label: '이름', value: me.name }, { label: '이메일', value: me.email }, { label: '역할', value: ROLE[me.role] }]} /><LogoutButton /></section>
        <section aria-labelledby="h-name"><h2 className="h2" id="h-name" style={{ marginBottom: 16 }}>이름 바꾸기</h2><NameForm name={me.name} /></section>
        <section aria-labelledby="h-pw"><h2 className="h2" id="h-pw" style={{ marginBottom: 16 }}>비밀번호 바꾸기</h2><PasswordForm email={me.email} /></section>
        <section aria-labelledby="h-leave"><h2 className="h2" id="h-leave" style={{ marginBottom: 8 }}>탈퇴</h2><p>탈퇴를 원하시면 교회 관리자에게 말씀해 주세요. 계정은 지워지고, 쓴 글과 댓글은 ‘탈퇴한 교인’으로 남습니다.</p></section>
      </div></div>
    </>
  )
}
