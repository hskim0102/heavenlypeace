import { desc, eq } from 'drizzle-orm'
import type { Ctx } from '@/lib/context'
import { boardHref, inBoards, listBoards, postHref } from '@/lib/boards/rows'
import { boards, posts } from '@/lib/db/schema'

/** 누가 요청하든 방문자가 볼 수 있는 주소만 준다. */
export async function publicPages(ctx: Ctx): Promise<{ path: string; updatedAt?: Date }[]> {
  const open = (await listBoards(ctx)).filter((board) => board.readAccess === 'public')
  const rows = await ctx.db.select({ id: posts.id, slug: boards.slug, createdAt: posts.createdAt, editedAt: posts.editedAt }).from(posts)
    .innerJoin(boards, eq(boards.id, posts.boardId)).where(inBoards(open)).orderBy(desc(posts.createdAt)).limit(10_000)
  return [
    ...['/', '/about', '/worship', '/practice', '/events', '/privacy', ...open.map((board) => boardHref(board.slug))].map((path) => ({ path })),
    ...rows.map((row) => ({ path: postHref(row.slug, row.id), updatedAt: row.editedAt ?? row.createdAt })),
  ]
}
