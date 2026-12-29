'use client'

import { logout } from '@/actions/auth'
import { FormStatus } from '@/components/form/FormStatus'
import { useSubmit } from '@/components/form/useSubmit'

export function LogoutButton() {
  const { result, pending, run } = useSubmit(logout)
  return (
    <div>
      <button type="button" className="txt" aria-disabled={pending || undefined} onClick={() => run(new FormData())}>로그아웃</button>
      <FormStatus result={result} />
    </div>
  )
}
