import 'server-only'
import { redirect } from 'next/navigation'
import type { Access, Resolved } from '@/lib/contracts'

/** 로그인이 필요하거나 승인 대기 중이면 이동시키고, 나머지 결과만 화면에 넘긴다. */
export function resolveAccess<T>(result: Access<T>, currentPath: string): Resolved<T> {
  if (result.access === 'login') redirect(`/login?next=${encodeURIComponent(currentPath)}`)
  if (result.access === 'pending') redirect('/pending')
  return result
}
