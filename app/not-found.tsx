import type { Metadata } from 'next'
import { Notice } from '@/components/ui/Notice'

export const metadata: Metadata = { title: '없는 화면' }

export default function NotFound() {
  return <Notice title="찾으시는 화면이 없습니다" text="주소를 다시 확인해 주세요." href="/" action="첫 화면으로" />
}
