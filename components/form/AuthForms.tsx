'use client'

import Link from 'next/link'
import { useRef } from 'react'
import { changePassword, login, resetPassword, signup, updateName } from '@/actions/auth'
import { LIMITS } from '@/lib/contracts'
import { Field } from './Field'
import { FormStatus } from './FormStatus'
import { PasswordField } from './PasswordField'
import { SubmitButton } from './SubmitButton'
import { useSubmit } from './useSubmit'

const PW_HINT = `${LIMITS.passwordMin}자 이상으로 정해 주세요.`

export function LoginForm({ next, fromMemberPage }: { next: string; fromMemberPage: boolean }) {
  const { result, pending, onSubmit, errors } = useSubmit(login)
  return (
    <form method="post" noValidate className="form" onSubmit={onSubmit}>
      {result && !result.ok ? <FormStatus result={result} /> : fromMemberPage && <p className="notebox">교인만 볼 수 있는 화면입니다. 로그인해 주세요.</p>}
      <input type="hidden" name="next" value={next} />
      <Field label="이메일" name="email" type="email" autoComplete="username" autoCapitalize="none" error={errors.email} />
      <PasswordField label="비밀번호" name="password" autoComplete="current-password" error={errors.password} />
      <SubmitButton pending={pending} label="로그인" pendingLabel="로그인하는 중" className="btn full" />
      <div>
        <Link className="btn line full" href="/signup">가입 신청</Link>
        <p style={{ marginTop: 12, textAlign: 'center' }}><Link className="txt" href="/forgot-password">비밀번호를 잊으셨나요?</Link></p>
      </div>
    </form>
  )
}

export function SignupForm({ consentText }: { consentText?: string }) {
  const { result, pending, onSubmit, errors } = useSubmit(signup)
  return (
    <form method="post" noValidate className="form" onSubmit={onSubmit}>
      <Field label="이름" name="name" autoComplete="name" maxLength={LIMITS.nameMax} hint="관리자가 알아볼 수 있도록 실제 이름을 적어 주세요." error={errors.name} />
      <Field label="이메일" name="email" type="email" autoComplete="username" autoCapitalize="none" error={errors.email} />
      <PasswordField label="비밀번호" name="password" autoComplete="new-password" hint={PW_HINT} error={errors.password} />
      <PasswordField label="비밀번호 확인" name="passwordConfirm" autoComplete="new-password" error={errors.passwordConfirm} />
      <div className="field">
        <p className="label">개인정보 수집과 이용</p>
        <p className={consentText ? undefined : 'wait'} id="consent-text" style={{ whiteSpace: 'pre-line' }}>{consentText || '동의 안내 문구는 준비 중입니다.'}</p>
        <p><Link className="txt" href="/privacy" target="_blank">개인정보 처리방침 보기<span className="sr"> (새 창)</span></Link></p>
        <label className="check"><input type="checkbox" name="consent" aria-invalid={errors.consent ? true : undefined} aria-describedby={errors.consent ? 'consent-text consent-err' : 'consent-text'} />개인정보 수집에 동의합니다</label>
        {errors.consent && <p className="err" id="consent-err">{errors.consent}</p>}
      </div>
      <FormStatus result={result} />
      <SubmitButton pending={pending} label="가입 신청" pendingLabel="신청하는 중" className="btn full" />
      <p style={{ textAlign: 'center' }}>이미 가입하셨나요? <Link className="txt" href="/login">로그인</Link></p>
    </form>
  )
}

export function ResetForm({ token, usable }: { token: string; usable: boolean }) {
  const { result, pending, onSubmit, errors } = useSubmit(resetPassword, { stay: true })
  if (result?.ok) {
    return <div role="status"><p className="notebox">비밀번호를 바꿨습니다. 새 비밀번호로 로그인해 주세요.</p><p style={{ marginTop: 24 }}><Link className="btn full" href="/login">로그인</Link></p></div>
  }
  // 성공 안내보다 뒤에 둔다. 저장하고 나면 이 링크도 쓸 수 없는 상태가 되기 때문이다.
  if (!usable) return <><p className="notebox bad">이 링크는 더 쓸 수 없습니다. 관리자에게 새 링크를 요청해 주세요.</p><p style={{ marginTop: 24 }}><Link className="btn line" href="/forgot-password">재설정 방법 보기</Link></p></>
  return (
    <form method="post" noValidate className="form" onSubmit={onSubmit}>
      <input type="hidden" name="token" value={token} />
      <PasswordField label="새 비밀번호" name="password" autoComplete="new-password" hint={PW_HINT} error={errors.password} />
      <PasswordField label="새 비밀번호 확인" name="passwordConfirm" autoComplete="new-password" error={errors.passwordConfirm} />
      <FormStatus result={result} />
      <SubmitButton pending={pending} label="비밀번호 바꾸기" className="btn full" />
    </form>
  )
}

export function NameForm({ name }: { name: string }) {
  const { result, pending, onSubmit, errors } = useSubmit(updateName)
  return (
    <form method="post" noValidate className="form" onSubmit={onSubmit}>
      <Field label="이름" name="name" defaultValue={name} autoComplete="name" maxLength={LIMITS.nameMax} error={errors.name} />
      <FormStatus result={result} />
      <div className="acts"><SubmitButton pending={pending} label="이름 저장" /></div>
    </form>
  )
}

export function PasswordForm({ email }: { email: string }) {
  const form = useRef<HTMLFormElement>(null)
  const { result, pending, onSubmit, errors } = useSubmit(changePassword, { onOk: () => form.current?.reset() })
  return (
    <form ref={form} method="post" noValidate className="form" onSubmit={onSubmit}>
      <input type="text" name="username" autoComplete="username" defaultValue={email} readOnly hidden />
      <PasswordField label="지금 비밀번호" name="currentPassword" autoComplete="current-password" error={errors.currentPassword} />
      <PasswordField label="새 비밀번호" name="password" autoComplete="new-password" hint={PW_HINT} error={errors.password} />
      <PasswordField label="새 비밀번호 확인" name="passwordConfirm" autoComplete="new-password" error={errors.passwordConfirm} />
      <FormStatus result={result} />
      <div className="acts"><SubmitButton pending={pending} label="비밀번호 바꾸기" /></div>
    </form>
  )
}
