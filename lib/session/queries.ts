import 'server-only'
import { cache } from 'react'
import type { Access, MyInfo, SignupPage, Viewer } from '@/lib/contracts'
import { safeNext } from '@/lib/auth/next-path'
import { isResetUsable } from '@/lib/auth/service'
import { canSignUp, readSettings } from '@/lib/site/settings'
import { getSessionUser, read } from './current'

export const getViewer = cache((): Promise<Viewer> =>
  read(async () => {
    const user = await getSessionUser()
    return user ? { role: user.role, name: user.name } : { role: 'guest' }
  }))

export async function getMyInfo(): Promise<Access<MyInfo>> {
  return read(async () => {
    const user = await getSessionUser()
    return user ? { access: 'ok', data: { name: user.name, email: user.email, role: user.role } } : { access: 'login' }
  })
}

const homeFor = async (next: string) => {
  const user = await getSessionUser()
  return user && (user.role === 'pending' ? '/pending' : next)
}

export async function getLoginPage(next: string | undefined): Promise<{ redirectTo?: string; next: string; fromMemberPage: boolean }> {
  return read(async () => {
    const safe = safeNext(next)
    const redirectTo = await homeFor(safe)
    return { next: safe, fromMemberPage: Boolean(next), ...(redirectTo && { redirectTo }) }
  })
}

export async function getSignupPage(): Promise<SignupPage> {
  return read(async ({ db }) => {
    const redirectTo = await homeFor('/nanum')
    const { privacy } = await readSettings(db)
    return { signupOpen: canSignUp(privacy), ...(redirectTo && { redirectTo }), ...(privacy.consentText && { consentText: privacy.consentText }) }
  })
}

export async function getResetPage(token: string): Promise<{ usable: boolean }> {
  return read(async (ctx) => ({ usable: await isResetUsable(ctx, token) }))
}
