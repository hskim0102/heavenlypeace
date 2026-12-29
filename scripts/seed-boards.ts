import { boards } from '../lib/db/schema'
import type { Db } from '../lib/db/client'

type Seed = typeof boards.$inferInsert
const open = { introPublic: true, readAccess: 'public', writeAccess: 'editor', commentsEnabled: false } as const
const guided = { introPublic: true, readAccess: 'member', writeAccess: 'member', commentsEnabled: true } as const
const closed = { introPublic: false, readAccess: 'member', writeAccess: 'member', commentsEnabled: true } as const

/** 기획 3장의 게시판 19개. 소개글과 서식은 지어내지 않고 비워 둔다. */
export const BOARD_SEEDS: Seed[] = ([
  { group: 'about', slug: 'nemo', name: '하늘평화는 네모다', ...open },
  { group: 'word', slug: 'sermon', name: '생활설교', ...open },
  { group: 'word', slug: 'poem', name: '시 이야기', ...open },
  { group: 'word', slug: 'heart', name: '기독교의 심장', ...open },
  { group: 'practice', slug: 'practice-body', name: '몸', ...guided },
  { group: 'practice', slug: 'practice-study', name: '공부', ...guided },
  { group: 'practice', slug: 'practice-ecology', name: '생태', ...guided },
  { group: 'practice', slug: 'practice-society', name: '사회', ...guided },
  { group: 'practice', slug: 'practice-parenting', name: '육아', ...guided },
  { group: 'together', slug: 'church-school', name: '교회학교', ...guided },
  { group: 'together', slug: 'beautiful-life', name: '아름다운생명사랑', ...guided },
  { group: 'nanum', slug: 'notice', name: '공지', ...closed, writeAccess: 'admin' },
  { group: 'nanum', slug: 'meditation', name: '우리의 묵상', ...closed, prefixes: ['21주년'] },
  { group: 'nanum', slug: 'prayer', name: '우리의 기도', ...closed },
  { group: 'nanum', slug: 'story', name: '우리들의 이야기', ...closed },
  { group: 'nanum', slug: 'album', name: '앨범', ...closed, layout: 'album' },
  { group: 'nanum', slug: 'yearly', name: '돌아보기·바라보기', ...closed, layout: 'yearly' },
  { group: 'nanum', slug: 'housekeeping', name: '우리의 살림', ...closed, prefixes: ['살림회의', '살림 총회록'] },
  { group: 'nanum', slug: 'committee', name: '하준이미래준비위원회', ...closed },
] satisfies Omit<Seed, 'sortOrder'>[]).map((seed, index) => ({ ...seed, sortOrder: (index + 1) * 10 }))

/** 이미 있는 게시판은 건드리지 않으므로 관리자가 고친 내용이 남는다. */
export async function seedBoards(db: Db): Promise<number> {
  return (await db.insert(boards).values(BOARD_SEEDS).onConflictDoNothing({ target: boards.slug }).returning({ id: boards.id })).length
}
