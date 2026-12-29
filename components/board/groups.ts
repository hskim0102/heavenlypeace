import type { BoardGroup } from '@/lib/contracts'

export const GROUP: Record<BoardGroup, { label: string; home?: { label: string; href: string } }> = {
  about: { label: '하늘평화', home: { label: '교회 소개', href: '/about' } },
  word: { label: '말씀' },
  practice: { label: '수련', home: { label: '다섯 가지 수련', href: '/practice' } },
  together: { label: '함께', home: { label: '일정', href: '/events' } },
  nanum: { label: '나눔마당', home: { label: '전체 새 글', href: '/nanum' } },
}
