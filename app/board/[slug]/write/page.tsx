import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { PostFormPage } from '@/components/board/PostFormPage'
import { Notice } from '@/components/ui/Notice'
import { getNewPostForm } from '@/lib/boards/queries'
import { resolveAccess } from '@/lib/session/access'

export const metadata: Metadata = { title: '글쓰기', robots: { index: false } }

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const r = resolveAccess(await getNewPostForm(slug), `/board/${slug}/write`)
  if (r.access === 'notfound') notFound()
  if (r.access === 'forbidden') return <Notice title="이 게시판에는 글을 쓸 수 없습니다" href={`/board/${slug}`} action="목록으로" />
  return <PostFormPage data={r.data} />
}
