import { asc, count, desc, eq, inArray, type SQL } from 'drizzle-orm'
import type { BoardInfo, BoardSummary, PostRow } from '@/lib/contracts'
import type { Ctx } from '@/lib/context'
import { attachments, boards, comments, posts, users } from '@/lib/db/schema'
import { excerpt, toText } from '@/lib/content/text'
import { canReadBoard, canSeeAuthor, type Actor } from '@/lib/permissions'
import { toPhoto } from '@/lib/storage/files'

export type Board = typeof boards.$inferSelect
export const LEFT_AUTHOR = '탈퇴한 교인'
const DAY = 86_400_000

export const boardHref = (slug: string) => `/board/${slug}`
export const postHref = (slug: string, id: number) => `/board/${slug}/${id}`
export const toSummary = (board: Board): BoardSummary => ({ slug: board.slug, name: board.name, href: boardHref(board.slug) })
export const toInfo = (board: Board): BoardInfo => ({
  ...toSummary(board), group: board.group, layout: board.layout, introHtml: board.introHtml,
  isPublic: board.readAccess === 'public', prefixes: board.prefixes,
})

export const listBoards = ({ db }: Ctx): Promise<Board[]> => db.select().from(boards).orderBy(asc(boards.group), asc(boards.sortOrder), asc(boards.id))
/** 여러 게시판을 묶어 읽을 때는 반드시 이 목록의 번호로 거른다. */
export const readable = (actor: Actor, all: Board[]): Board[] => all.filter((board) => canReadBoard(actor, board))

/** 이미 읽기 권한을 확인한 게시판의 글만 넘겨받는다. 줄마다 다시 조회하지 않는다. */
export async function loadRows(
  { db, actor, now }: Ctx, where: SQL | undefined, options: { limit: number; offset?: number; orderBy?: SQL[] },
): Promise<PostRow[]> {
  const rows = await db.select({
    id: posts.id, title: posts.title, bodyText: posts.bodyText, prefix: posts.prefix, year: posts.year, youtubeId: posts.youtubeId,
    isPinned: posts.isPinned, createdAt: posts.createdAt, authorName: users.name,
    boardSlug: boards.slug, boardName: boards.name, readAccess: boards.readAccess, commentsEnabled: boards.commentsEnabled,
  }).from(posts).innerJoin(boards, eq(boards.id, posts.boardId)).leftJoin(users, eq(users.id, posts.authorId))
    .where(where).orderBy(...(options.orderBy ?? [desc(posts.createdAt), desc(posts.id)])).limit(options.limit).offset(options.offset ?? 0)
  if (rows.length === 0) return []

  const ids = rows.map((row) => row.id)
  const files = await db.select({
    id: attachments.id, postId: attachments.postId, kind: attachments.kind, width: attachments.width, height: attachments.height, alt: attachments.alt,
  }).from(attachments).where(inArray(attachments.postId, ids)).orderBy(asc(attachments.postId), asc(attachments.sortOrder))
  const counts = new Map((await db.select({ postId: comments.postId, n: count() }).from(comments)
    .where(inArray(comments.postId, ids)).groupBy(comments.postId)).map((row) => [row.postId, row.n]))

  return rows.map((row) => {
    const own = files.filter((file) => file.postId === row.id)
    const photos = own.filter((file) => file.kind === 'image')
    return {
      id: row.id, title: row.title, href: postHref(row.boardSlug, row.id), boardSlug: row.boardSlug, boardName: row.boardName,
      createdAt: row.createdAt.toISOString(), hasAttachment: own.length > 0, hasVideo: row.youtubeId !== null, photoCount: photos.length,
      isNew: now.getTime() - row.createdAt.getTime() < DAY, isPinned: row.isPinned,
      ...(row.prefix && { prefix: row.prefix }),
      ...(row.year !== null && { year: row.year }),
      ...(row.readAccess === 'public' && row.bodyText && { excerpt: excerpt(row.bodyText) }),
      ...(photos[0] && { thumb: toPhoto(photos[0], `${row.title}, 사진 1`).thumb }),
      ...(canSeeAuthor(actor) && { authorName: row.authorName ?? LEFT_AUTHOR }),
      ...(row.commentsEnabled && { commentCount: counts.get(row.id) ?? 0 }),
    }
  })
}

export const introExcerpt = (html: string): string | undefined => excerpt(toText(html)) || undefined
export const inBoards = (list: Board[]): SQL => inArray(posts.boardId, list.map((board) => board.id))
