import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { PostView } from '@/components/board/PostView'
import { Notice } from '@/components/ui/Notice'
import { getPost } from '@/lib/boards/queries'
import { resolveAccess } from '@/lib/session/access'

type Props = { params: Promise<{ slug: string; id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, id } = await params
  const r = await getPost(slug, id)
  if (r.access !== 'ok') return { title: '글 읽기', robots: { index: false } }
  return { title: r.data.title, robots: r.data.board.isPublic ? undefined : { index: false } }
}

export default async function Page({ params }: Props) {
  const { slug, id } = await params
  const r = resolveAccess(await getPost(slug, id), `/board/${slug}/${id}`)
  if (r.access === 'notfound') notFound()
  if (r.access === 'forbidden') return <Notice title="볼 수 없는 화면입니다" href="/" action="첫 화면으로" />
  return <PostView key={r.data.id} post={r.data} />
}
