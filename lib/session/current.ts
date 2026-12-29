import 'server-only'
import { cache } from 'react'
import { cookies, headers } from 'next/headers'
import type { FormResult } from '@/lib/contracts'
import type { Ctx } from '@/lib/context'
import { getDb, safeError } from '@/lib/db/client'
import { SERVER_ERROR } from '@/lib/form'
import { findSession, type NewSession, type SessionUser } from '@/lib/auth/sessions'

const secure = process.env.NODE_ENV === 'production' && !process.env.SITE_URL?.startsWith('http://localhost')
const COOKIE = secure ? '__Host-hp_session' : 'hp_session'

/** 요청마다 한 번만 DB를 읽는다. 쿠키를 읽으므로 이 함수를 쓰는 화면은 요청 때 그려진다. */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(COOKIE)?.value
  return token && /^[\w-]{43}$/.test(token) ? findSession(getDb(), token, new Date()) : null
})

export const getContext = cache(async (): Promise<Ctx> => {
  const user = await getSessionUser()
  return { db: getDb(), actor: user && { id: user.id, role: user.role }, now: new Date() }
})

export async function setSessionCookie(session: NewSession) {
  (await cookies()).set(COOKIE, session.token, { httpOnly: true, secure, sameSite: 'lax', path: '/', expires: session.expiresAt })
}
export async function clearSessionCookie() {
  (await cookies()).set(COOKIE, '', { httpOnly: true, secure, sameSite: 'lax', path: '/', maxAge: 0 })
}

/** 호스팅이 덮어쓰는 헤더만 믿는다. 설정하지 않으면 IP별 제한을 건너뛴다. */
export async function clientIp(): Promise<string | null> {
  const name = process.env.CLIENT_IP_HEADER
  if (!name) return null
  return (await headers()).get(name)?.split(',').at(-1)?.trim() || null
}

/** 조회: 개인정보가 담긴 DB 오류를 가린 뒤 다시 던진다. */
export async function read<T>(work: (ctx: Ctx) => Promise<T>): Promise<T> {
  const ctx = await getContext()
  try {
    return await work(ctx)
  } catch (error) {
    throw safeError(error)
  }
}

/** 저장: 예외를 화면용 결과로 바꾼다. */
export async function run<T extends FormResult>(work: (ctx: Ctx) => Promise<T>): Promise<T | FormResult> {
  try {
    return await work(await getContext())
  } catch (error) {
    console.error(safeError(error))
    return SERVER_ERROR
  }
}
