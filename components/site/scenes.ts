import type { BoardGroup } from '@/lib/contracts'

/** 새벽부터 밤까지 다섯 하늘. 다섯 수련도 이 순서를 따른다. */
export const SCENES = ['dawn', 'morning', 'day', 'dusk', 'night'] as const
export type Scene = (typeof SCENES)[number]

const BY_SLUG: Record<string, Scene> = {
  nemo: 'morning', sermon: 'dawn', poem: 'dusk', heart: 'night',
  'practice-body': 'dawn', 'practice-study': 'morning', 'practice-ecology': 'day', 'practice-society': 'dusk', 'practice-parenting': 'night',
}
/** 나눔마당은 글 목록이 먼저이므로 하늘을 넣지 않는다. */
export const boardScene = (group: BoardGroup, slug: string): Scene | undefined => (group === 'nanum' ? undefined : BY_SLUG[slug] ?? 'day')
