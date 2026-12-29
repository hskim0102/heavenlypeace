import type { Metadata } from 'next'
import { NanumView } from '@/components/board/NanumView'
import { Notice } from '@/components/ui/Notice'
import { getNanum } from '@/lib/boards/queries'
import { resolveAccess } from '@/lib/session/access'

export const metadata: Metadata = { title: '나눔마당', robots: { index: false } }

export default async function Page() {
  const r = resolveAccess(await getNanum(), '/nanum')
  if (r.access !== 'ok') return <Notice title="볼 수 없는 화면입니다" href="/" action="첫 화면으로" />
  return <NanumView data={r.data} />
}
