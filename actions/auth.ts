'use server'

import { revalidatePath } from 'next/cache'
import type { FormResult } from '@/lib/contracts'
import * as auth from '@/lib/auth/service'
import { deleteSession } from '@/lib/auth/sessions'
import { SESSION_LOST } from '@/lib/form'
import { clearSessionCookie, clientIp, getSessionUser, run, setSessionCookie } from '@/lib/session/current'

async function finish({ result, session }: auth.AuthResult): Promise<FormResult> {
  if (session) await setSessionCookie(session)
  if (result.ok) revalidatePath('/', 'layout')
  return result
}

export async function signup(_prev: FormResult | null, form: FormData): Promise<FormResult> {
  return run(async (ctx) => finish(await auth.signup(ctx, form, await clientIp())))
}

export async function login(_prev: FormResult | null, form: FormData): Promise<FormResult> {
  return run(async (ctx) => finish(await auth.login(ctx, form, await clientIp())))
}

export async function logout(): Promise<FormResult> {
  return run(async ({ db }) => {
    const user = await getSessionUser()
    if (user) await deleteSession(db, user.sessionHash)
    await clearSessionCookie()
    revalidatePath('/', 'layout')
    return { ok: true, redirectTo: '/' }
  })
}

export async function resetPassword(_prev: FormResult | null, form: FormData): Promise<FormResult> {
  return run(async (ctx) => {
    const result = await auth.resetPassword(ctx, form)
    if (result.ok) await clearSessionCookie()
    return result
  })
}

export async function updateName(_prev: FormResult | null, form: FormData): Promise<FormResult> {
  return run(async (ctx) => finish({ result: await auth.updateName(ctx, form) }))
}

export async function changePassword(_prev: FormResult | null, form: FormData): Promise<FormResult> {
  return run(async (ctx) => {
    const user = await getSessionUser()
    return user ? auth.changePassword(ctx, form, user.sessionHash) : SESSION_LOST
  })
}
