'use client'

import { useParams } from 'next/navigation'
import { Notice } from '@/components/ui/Notice'

export default function PostNotFound() {
  const { slug } = useParams<{ slug: string }>()
  return <Notice title="글을 찾을 수 없습니다" text="지워졌거나 주소가 바뀌었을 수 있습니다." href={`/board/${slug}`} action="목록으로" />
}
