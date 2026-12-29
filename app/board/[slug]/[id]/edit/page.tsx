import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { PostFormPage } from '@/components/board/PostFormPage'
import { Notice } from '@/components/ui/Notice'
import { getEditPostForm } from '@/lib/boards/queries'
import { resolveAccess } from '@/lib/session/access'

export const metadata: Metadata = { title: '글 고치기', robots: { index: false } }

export default async function Page({ params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params
  const r = resolveAccess(await getEditPostForm(slug, id), `/board/${slug}/${id}/edit`)
  if (r.access === 'notfound') notFound()
  if (r.access === 'forbidden') return <Notice title="직접 쓴 글만 고칠 수 있습니다" href={`/board/${slug}/${id}`} action="글로 돌아가기" />
  return <PostFormPage data={r.data} />
}
