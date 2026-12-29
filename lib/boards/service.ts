import { randomUUID } from 'node:crypto'
import { and, asc, count, desc, eq, gte, ilike, max, notInArray, or, sql } from 'drizzle-orm'
import {
  LIMITS, type Access, type BoardPage, type FormResult, type NanumData, type PostDetail, type PostFormData,
} from '@/lib/contracts'
import type { Ctx } from '@/lib/context'
import { sanitize } from '@/lib/content/sanitize'
import { emptyToBlank, toStanzas, toText } from '@/lib/content/text'
import { youtubeId, youtubeUrl } from '@/lib/content/youtube'
import type { Db } from '@/lib/db/client'
import { attachments, boards, comments, posts, users } from '@/lib/db/schema'
import { listUpcoming } from '@/lib/events/service'
import { checked, denied, Errors, invalid, isUuid, line, notFound, parseId, SESSION_LOST, text } from '@/lib/form'
import {
  canComment, canDeleteComment, canDeletePost, canEditComment, canEditPost, canPin, canReadBoard, canReadIntro, canSeeAuthor,
  canWritePost, isMember, type Actor,
} from '@/lib/permissions'
import { attachFiles, detachPostFiles, FileChoiceError, parseFileChoices, toFileRef, toPhoto, toUploaded } from '@/lib/storage/files'
import { kstMonth, kstYear } from '@/lib/time'
import { boardHref, inBoards, LEFT_AUTHOR, listBoards, loadRows, postHref, readable, toInfo, toSummary, type Board } from './rows'

/** 저장·지우기 결과. removedFiles는 액션이 저장소에서 지우고 화면에는 보내지 않는다. */
export type Mutation = { result: FormResult; removedFiles?: string[] }

const PAGE_SIZE = { list: 20, album: 24, yearly: 20 }
const NO_POST = '글을 찾을 수 없습니다. 지워졌거나 주소가 바뀌었을 수 있습니다.'
const DAY = 86_400_000

const findBoard = async (db: Db, slug: string): Promise<Board | undefined> => (await db.select().from(boards).where(eq(boards.slug, slug)))[0]
const blocked = (actor: Actor): { access: 'login' | 'pending' | 'forbidden' } =>
  ({ access: actor === null ? 'login' : actor.role === 'pending' ? 'pending' : 'forbidden' })
const siblingsOf = async (ctx: Ctx, board: Board) =>
  (await listBoards(ctx)).filter((other) => other.group === board.group && canReadIntro(ctx.actor, other)).map(toSummary)

export async function getBoardPage(
  ctx: Ctx, slug: string, q: { page?: string; prefix?: string; q?: string; year?: string },
): Promise<Access<BoardPage>> {
  const { db, actor, now } = ctx
  const board = await findBoard(db, slug)
  if (!board) return { access: 'notfound' }
  if (!canReadIntro(actor, board)) return blocked(actor)
  const base = { board: toInfo(board), siblings: await siblingsOf(ctx, board) }
  if (!canReadBoard(actor, board)) {
    return { access: 'ok', data: { canRead: false, need: actor === null ? 'login' : 'approval', ...base } }
  }

  const query = (q.q ?? '').replaceAll('\0', '').replace(/\s+/g, ' ').trim().slice(0, 100)
  const prefix = q.prefix && board.prefixes.includes(q.prefix) ? q.prefix : undefined
  const yearly = board.layout === 'yearly'
  const withPosts = yearly
    ? (await db.selectDistinct({ year: posts.year }).from(posts).where(eq(posts.boardId, board.id)).orderBy(desc(posts.year)))
        .flatMap((row) => row.year ?? [])
    : []
  const asked = /^20\d\d$/.test(q.year ?? '') ? Number(q.year) : undefined
  const year = yearly ? asked ?? withPosts[0] ?? board.templateYear ?? kstYear(now) : undefined
  const years = yearly ? [...new Set([...withPosts, year!])].sort((a, b) => b - a) : []

  const like = `%${query.replace(/[\\%_]/g, '\\$&')}%`
  const filtered = Boolean(query || prefix || yearly)
  const where = and(
    eq(posts.boardId, board.id),
    year === undefined ? undefined : eq(posts.year, year),
    prefix ? eq(posts.prefix, prefix) : undefined,
    query ? or(ilike(posts.title, like), ilike(posts.bodyText, like)) : undefined,
    filtered ? undefined : eq(posts.isPinned, false), // 고정 글은 목록 위에 따로 보인다
  )
  const [total] = await db.select({ n: count() }).from(posts).where(where)
  const size = PAGE_SIZE[board.layout]
  const totalPages = Math.max(1, Math.ceil(total!.n / size))
  const page = Math.min(parseId(q.page ?? '') ?? 1, totalPages)
  const items = await loadRows(ctx, where, {
    limit: size, offset: (page - 1) * size,
    ...(yearly && { orderBy: [sql`${users.name} asc nulls last`, desc(posts.createdAt), desc(posts.id)] }),
  })
  const pinned = filtered || page > 1 ? [] : await loadRows(ctx, and(eq(posts.boardId, board.id), eq(posts.isPinned, true)), { limit: 20 })
  return {
    access: 'ok',
    data: {
      canRead: true, canWrite: canWritePost(actor, board), ...base, pinned, posts: { items, page, totalPages }, years,
      ...(prefix && { prefix }), ...(query && { query }), ...(year !== undefined && { year }),
    },
  }
}

/** 권한을 먼저 보고, 통과한 뒤에만 그 게시판 안에서 글을 찾는다. */
async function openPost(ctx: Ctx, slug: string, idText: string) {
  const board = await findBoard(ctx.db, slug)
  if (!board) return { access: 'notfound' as const }
  if (!canReadBoard(ctx.actor, board)) return blocked(ctx.actor)
  const id = parseId(idText)
  const [row] = id === null ? [] : await ctx.db.select({ post: posts, authorName: users.name }).from(posts)
    .leftJoin(users, eq(users.id, posts.authorId)).where(and(eq(posts.id, id), eq(posts.boardId, board.id)))
  return row ? { access: 'ok' as const, board, ...row } : { access: 'notfound' as const }
}

export async function getPost(ctx: Ctx, slug: string, idText: string): Promise<Access<PostDetail>> {
  const { db, actor } = ctx
  const found = await openPost(ctx, slug, idText)
  if (found.access !== 'ok') return found
  const { board, post, authorName } = found

  const files = await db.select().from(attachments).where(eq(attachments.postId, post.id)).orderBy(asc(attachments.sortOrder))
  const photos = files.filter((file) => file.kind === 'image')
  const thread = board.commentsEnabled && isMember(actor)
    ? await db.select({ comment: comments, authorName: users.name }).from(comments)
        .leftJoin(users, eq(users.id, comments.authorId)).where(eq(comments.postId, post.id)).orderBy(asc(comments.id))
    : null
  // JS 날짜는 마이크로초를 버리므로 비교는 DB 안에서 한다.
  const self = sql`(select p.created_at, p.id from posts p where p.id = ${post.id})`
  const beside = async (older: boolean) => {
    const order = older ? [desc(posts.createdAt), desc(posts.id)] : [asc(posts.createdAt), asc(posts.id)]
    const [row] = await db.select({ id: posts.id, title: posts.title }).from(posts)
      .where(and(eq(posts.boardId, board.id), older ? sql`(${posts.createdAt}, ${posts.id}) < ${self}` : sql`(${posts.createdAt}, ${posts.id}) > ${self}`))
      .orderBy(...order).limit(1)
    return row && { title: row.title, href: postHref(slug, row.id) }
  }
  const [prev, next] = [await beside(true), await beside(false)]
  return {
    access: 'ok',
    data: {
      id: post.id, board: toInfo(board), title: post.title, createdAt: post.createdAt.toISOString(), viewCount: post.viewCount, bodyHtml: post.bodyHtml,
      ...(post.prefix && { prefix: post.prefix }), ...(post.year !== null && { year: post.year }),
      ...(canSeeAuthor(actor) && { authorName: authorName ?? LEFT_AUTHOR }),
      ...(post.editedAt && { editedAt: post.editedAt.toISOString() }),
      ...(board.slug === 'poem' && { stanzas: toStanzas(post.bodyHtml) }),
      ...(post.youtubeId && { youtubeId: post.youtubeId }),
      photos: photos.map((file, index) => toPhoto(file, `${post.title}, 사진 ${index + 1}`)),
      files: files.filter((file) => file.kind === 'document').map(toFileRef),
      ...(thread && {
        comments: thread.map(({ comment, authorName: name }) => ({
          id: comment.id, authorName: name ?? LEFT_AUTHOR, createdAt: comment.createdAt.toISOString(), text: comment.body,
          ...(comment.editedAt && { editedAt: comment.editedAt.toISOString() }),
          canEdit: canEditComment(actor, board, comment), canDelete: canDeleteComment(actor, board, comment),
        })),
      }),
      ...(prev && { prev }), ...(next && { next }),
      canEdit: canEditPost(actor, board, post), canDelete: canDeletePost(actor, board, post), canComment: canComment(actor, board),
    },
  }
}

const yearChoices = (board: Board, now: Date, current?: number | null): number[] => {
  if (board.layout !== 'yearly') return []
  const thisYear = kstYear(now)
  return [...new Set([thisYear + 1, thisYear, thisYear - 1, board.templateYear, current].filter((year): year is number => year != null))].sort((a, b) => b - a)
}

export async function getNewPostForm({ db, actor, now }: Ctx, slug: string): Promise<Access<PostFormData>> {
  const board = await findBoard(db, slug)
  if (!board) return { access: 'notfound' }
  if (!canWritePost(actor, board)) return blocked(actor)
  const yearly = board.layout === 'yearly'
  const year = yearly ? board.templateYear ?? kstYear(now) : undefined
  return {
    access: 'ok',
    data: {
      mode: 'create', board: toInfo(board), canPin: canPin(actor), submissionKey: randomUUID(), years: yearChoices(board, now),
      hasTemplate: board.templateHtml !== '',
      initial: {
        title: yearly ? `${year} ${board.name}` : '', bodyHtml: yearly ? board.templateHtml : '', youtubeUrl: '', isPinned: false, files: [],
        ...(year !== undefined && { year }),
      },
    },
  }
}

export async function getEditPostForm(ctx: Ctx, slug: string, idText: string): Promise<Access<PostFormData>> {
  const { db, actor, now } = ctx
  const found = await openPost(ctx, slug, idText)
  if (found.access !== 'ok') return found
  const { board, post } = found
  if (!canEditPost(actor, board, post)) return blocked(actor)
  const files = await db.select().from(attachments).where(eq(attachments.postId, post.id)).orderBy(asc(attachments.sortOrder))
  return {
    access: 'ok',
    data: {
      mode: 'edit', board: toInfo(board), canPin: canPin(actor), submissionKey: post.submissionKey, years: yearChoices(board, now, post.year),
      hasTemplate: board.templateHtml !== '',
      initial: {
        id: post.id, title: post.title, bodyHtml: post.bodyHtml, youtubeUrl: youtubeUrl(post.youtubeId), isPinned: post.isPinned, files: files.map(toUploaded),
        ...(post.prefix && { prefix: post.prefix }), ...(post.year !== null && { year: post.year }),
      },
    },
  }
}

export async function savePost({ db, actor, now }: Ctx, form: FormData): Promise<Mutation> {
  if (!actor) return { result: SESSION_LOST }
  const editing = text(form, 'mode') === 'edit'
  const rawBody = text(form, 'bodyHtml')
  const title = line(form, 'title')
  const submissionKey = text(form, 'submissionKey')
  const choices = parseFileChoices(text(form, 'files'))
  const errors = new Errors()

  try {
    return await db.transaction(async (tx): Promise<Mutation> => {
      const board = await findBoard(tx, text(form, 'slug'))
      if (!board) return { result: notFound('게시판을 찾을 수 없습니다.') }
      if (!canReadBoard(actor, board)) return { result: denied(actor) }

      let existing: typeof posts.$inferSelect | undefined
      if (editing) {
        const id = parseId(text(form, 'id'))
        if (id !== null) [existing] = await tx.select().from(posts).where(and(eq(posts.id, id), eq(posts.boardId, board.id))).for('update')
        if (!existing) return { result: notFound(NO_POST) }
        if (!canEditPost(actor, board, existing)) return { result: denied(actor, '직접 쓴 글만 고칠 수 있습니다.') }
      } else if (!canWritePost(actor, board)) {
        return { result: denied(actor, '이 게시판에는 글을 쓸 수 없습니다.') }
      }

      if (!title) errors.add('title', '제목을 적어 주세요.')
      else if (Array.from(title).length > LIMITS.titleMax) errors.add('title', `제목은 ${LIMITS.titleMax}자까지 적을 수 있습니다.`)

      const bodyHtml = emptyToBlank(sanitize(rawBody))
      const bodyText = toText(bodyHtml)
      if (!bodyText && board.layout !== 'album') errors.add('bodyHtml', '내용을 적어 주세요.')
      else if (bodyText.length > LIMITS.bodyTextMax || bodyHtml.length > LIMITS.bodyTextMax * 6) errors.add('bodyHtml', '내용이 너무 깁니다. 나누어 올려 주세요.')

      const prefix = line(form, 'prefix') || null
      if (prefix && !board.prefixes.includes(prefix) && prefix !== existing?.prefix) errors.add('prefix', '말머리를 다시 골라 주세요.')

      const yearText = text(form, 'year')
      const year = board.layout === 'yearly' ? (/^20\d\d$/.test(yearText) ? Number(yearText) : null) : null
      if (board.layout === 'yearly' && year === null) errors.add('year', '연도를 골라 주세요.')

      const video = line(form, 'youtubeUrl')
      const videoId = video ? youtubeId(video) : null
      if (video && !videoId) errors.add('youtubeUrl', '유튜브 주소가 아닙니다. 영상의 공유 주소를 붙여 넣어 주세요.')
      if (!choices) errors.add('files', `첨부를 다시 확인해 주세요. 글 하나에 ${LIMITS.filesPerPost}개까지 올릴 수 있습니다.`)
      if (!editing && !isUuid(submissionKey)) return { result: { ok: false, message: '화면을 새로 연 뒤 다시 올려 주세요.' } }
      if (errors.any) return { result: invalid(errors) }

      const isPinned = canPin(actor) ? checked(form, 'isPinned') : existing?.isPinned ?? false
      const values = { title, bodyHtml, bodyText, prefix, year, youtubeId: videoId, isPinned }
      let postId: number
      if (existing) {
        postId = existing.id
        await tx.update(posts).set({ ...values, editedAt: now }).where(eq(posts.id, postId))
      } else {
        const [created] = await tx.insert(posts).values({ ...values, boardId: board.id, authorId: actor.id, submissionKey, createdAt: now })
          .onConflictDoNothing({ target: posts.submissionKey }).returning({ id: posts.id })
        if (!created) {
          // 두 번 눌렀다. 먼저 만든 글로 보낸다.
          const [first] = await tx.select({ id: posts.id }).from(posts)
            .where(and(eq(posts.submissionKey, submissionKey), eq(posts.authorId, actor.id), eq(posts.boardId, board.id)))
          return { result: first ? { ok: true, redirectTo: postHref(board.slug, first.id) } : { ok: false, message: '화면을 새로 연 뒤 다시 올려 주세요.' } }
        }
        postId = created.id
      }
      const { kinds, removed } = await attachFiles(tx, actor.id, { postId }, choices!, now)
      if (board.layout === 'album' && !kinds.includes('image') && !videoId) {
        errors.add('files', '사진을 고르거나 유튜브 주소를 넣어 주세요.')
        throw new Rollback(invalid(errors))
      }
      return { result: { ok: true, redirectTo: postHref(board.slug, postId) }, removedFiles: removed }
    })
  } catch (error) {
    if (error instanceof Rollback) return { result: error.result }
    if (error instanceof FileChoiceError) {
      errors.add('files', '쓸 수 없는 첨부가 있습니다. 빼고 다시 올려 주세요.')
      return { result: invalid(errors) }
    }
    throw error
  }
}

class Rollback extends Error {
  readonly result: FormResult
  constructor(result: FormResult) { super('rollback'); this.result = result }
}

/** 글과 게시판을 함께 잠가 읽는다. 읽을 수 없는 글은 없는 글과 똑같이 답한다. */
async function lockPost(tx: Db, actor: Actor, idText: string) {
  const id = parseId(idText)
  if (id === null) return null
  const [row] = await tx.select({ post: posts, board: boards }).from(posts).innerJoin(boards, eq(boards.id, posts.boardId))
    .where(eq(posts.id, id)).for('update', { of: posts })
  return row && canReadBoard(actor, row.board) ? row : null
}

export async function deletePost({ db, actor, now }: Ctx, form: FormData): Promise<Mutation> {
  if (!actor) return { result: SESSION_LOST }
  return db.transaction(async (tx) => {
    const row = await lockPost(tx, actor, text(form, 'id'))
    if (!row) return { result: isMember(actor) ? notFound(NO_POST) : denied(actor) }
    if (!canDeletePost(actor, row.board, row.post)) return { result: denied(actor, '직접 쓴 글만 지울 수 있습니다.') }
    const removedFiles = await detachPostFiles(tx, row.post.id, now)
    await tx.delete(posts).where(eq(posts.id, row.post.id))
    return { result: { ok: true, message: '글을 지웠습니다.', redirectTo: boardHref(row.board.slug) }, removedFiles }
  })
}

export async function saveComment({ db, actor, now }: Ctx, form: FormData): Promise<FormResult> {
  if (!actor) return SESSION_LOST
  const body = text(form, 'text').replace(/\r\n?/g, '\n').trim()
  return db.transaction(async (tx) => {
    const row = await lockPost(tx, actor, text(form, 'postId'))
    if (!row) return isMember(actor) ? notFound(NO_POST) : denied(actor)
    if (!canComment(actor, row.board)) return denied(actor, '이 글에는 댓글을 쓸 수 없습니다.')
    const errors = new Errors()
    if (!body) errors.add('text', '댓글 내용을 적어 주세요.')
    else if (Array.from(body).length > LIMITS.commentMax) errors.add('text', `댓글은 ${LIMITS.commentMax}자까지 적을 수 있습니다.`)
    if (errors.any) return invalid(errors, { text: body })

    const idText = text(form, 'id')
    if (!idText) {
      await tx.insert(comments).values({ postId: row.post.id, authorId: actor.id, body, createdAt: now })
      return { ok: true, message: '댓글을 올렸습니다.' }
    }
    const id = parseId(idText)
    const [comment] = id === null ? [] : await tx.select().from(comments).where(and(eq(comments.id, id), eq(comments.postId, row.post.id))).for('update')
    if (!comment) return notFound('댓글을 찾을 수 없습니다. 이미 지워졌을 수 있습니다.')
    if (!canEditComment(actor, row.board, comment)) return denied(actor, '직접 쓴 댓글만 고칠 수 있습니다.')
    await tx.update(comments).set({ body, editedAt: now }).where(eq(comments.id, comment.id))
    return { ok: true, message: '저장했습니다.' }
  })
}

export async function deleteComment({ db, actor }: Ctx, form: FormData): Promise<FormResult> {
  if (!actor) return SESSION_LOST
  const id = parseId(text(form, 'id'))
  return db.transaction(async (tx) => {
    const [row] = id === null ? [] : await tx.select({ comment: comments, board: boards }).from(comments)
      .innerJoin(posts, eq(posts.id, comments.postId)).innerJoin(boards, eq(boards.id, posts.boardId))
      .where(eq(comments.id, id)).for('update', { of: comments })
    if (!row || !canReadBoard(actor, row.board)) return isMember(actor) ? notFound('댓글을 찾을 수 없습니다. 이미 지워졌을 수 있습니다.') : denied(actor)
    if (!canDeleteComment(actor, row.board, row.comment)) return denied(actor, '직접 쓴 댓글만 지울 수 있습니다.')
    await tx.delete(comments).where(eq(comments.id, row.comment.id))
    return { ok: true, message: '댓글을 지웠습니다.' }
  })
}

export async function recordView({ db, actor }: Ctx, postId: number): Promise<void> {
  if (!Number.isInteger(postId) || parseId(String(postId)) === null) return
  const [row] = await db.select({ board: boards }).from(posts).innerJoin(boards, eq(boards.id, posts.boardId)).where(eq(posts.id, postId))
  if (row && canReadBoard(actor, row.board)) await db.update(posts).set({ viewCount: sql`${posts.viewCount} + 1` }).where(eq(posts.id, postId))
}

export async function getNanum(ctx: Ctx): Promise<Access<NanumData>> {
  const { db, actor, now } = ctx
  if (!isMember(actor)) return blocked(actor)
  const all = await listBoards(ctx)
  const open = readable(actor, all)
  const notice = open.find((board) => board.slug === 'notice')
  const notices = notice ? await loadRows(ctx, eq(posts.boardId, notice.id), { limit: 3, orderBy: [desc(posts.isPinned), desc(posts.createdAt), desc(posts.id)] }) : []
  const shown = notices.map((post) => post.id)
  const latest = await loadRows(ctx, and(inBoards(open), shown.length ? notInArray(posts.id, shown) : undefined), { limit: 10 })
  const popular = await loadRows(ctx, and(inBoards(open), gte(posts.createdAt, new Date(now.getTime() - 30 * DAY))), {
    limit: 5, orderBy: [desc(posts.viewCount), desc(posts.createdAt), desc(posts.id)],
  })
  const newest = new Map((await db.select({ boardId: posts.boardId, at: max(posts.createdAt) }).from(posts).where(inBoards(open)).groupBy(posts.boardId))
    .map((row) => [row.boardId, row.at]))
  const month = kstMonth(now)
  return {
    access: 'ok',
    data: {
      notices, latest, popular, month, events: await listUpcoming(ctx, 5),
      boards: open.filter((board) => board.group === 'nanum')
        .map((board) => ({ ...toSummary(board), hasNew: now.getTime() - (newest.get(board.id)?.getTime() ?? 0) < DAY })),
      writableBoards: all.filter((board) => canWritePost(actor, board)).map((board) => ({ name: board.name, href: `${boardHref(board.slug)}/write` })),
    },
  }
}
