import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { BoardView } from '@/components/board/BoardView'
import { Notice } from '@/components/ui/Notice'
import { str, type Search } from '@/components/ui/params'
import { getBoardPage } from '@/lib/boards/queries'
import { resolveAccess } from '@/lib/session/access'
import { getViewer } from '@/lib/session/queries'

type Props = { params: Promise<{ slug: string }>; searchParams: Search }

async function load({ params, searchParams }: Props) {
  const [{ slug }, q] = await Promise.all([params, searchParams])
  return { slug, result: await getBoardPage(slug, { page: str(q.page), prefix: str(q.prefix), q: str(q.q), year: str(q.year) }) }
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { result } = await load(props)
  if (result.access !== 'ok') return { title: '게시판', robots: { index: false } }
  const { board } = result.data
  return { title: board.name, robots: board.isPublic ? undefined : { index: false } }
}

export default async function Page(props: Props) {
  const { slug, result } = await load(props)
  const r = resolveAccess(result, `/board/${slug}`)
  if (r.access === 'notfound') notFound()
  if (r.access === 'forbidden') return <Notice title="볼 수 없는 화면입니다" href="/" action="첫 화면으로" />
  return <BoardView data={r.data} role={(await getViewer()).role} />
}
