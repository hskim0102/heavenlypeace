import { and, asc, count, eq, gt, inArray, isNull, lte } from 'drizzle-orm'
import { LIMITS, type FileRef, type Photo, type UploadedFile } from '@/lib/contracts'
import type { Ctx } from '@/lib/context'
import type { Db } from '@/lib/db/client'
import { attachments, boards, posts } from '@/lib/db/schema'
import { isUuid } from '@/lib/form'
import { canReadFile, canUpload } from '@/lib/permissions'
import { convertImage, documentMime, extensionOf, IMAGE_EXT, isDocument, isHeic } from './inspect'
import { allKeys, finalKeys, incomingKey, type FileStore, type UploadTarget } from './store'

const KEEP_MS = 48 * 3_600_000
const MAX_UNATTACHED = 200

export type FileErrorCode = 'type' | 'video' | 'heic' | 'size' | 'session' | 'forbidden' | 'server'
export type FileFailure = { ok: false; error: { code: FileErrorCode; message: string } }
export type Prepared = { ok: true; id: string; target: UploadTarget } | FileFailure
export type Finished = { ok: true; file: UploadedFile } | FileFailure

export function fileFailure(code: FileErrorCode, name = ''): FileFailure {
  const message = {
    type: `"${name}"은 올릴 수 없는 파일입니다. 사진, PDF, 한글, 오피스 문서를 올려 주세요.`,
    video: '영상 파일은 올릴 수 없습니다. 유튜브에 올린 뒤 주소를 넣어 주세요.',
    heic: '아이폰 HEIC 사진은 올릴 수 없습니다. JPG로 바꿔 올려 주세요.',
    size: `"${name}"은 20MB가 넘어 올릴 수 없습니다. 크기를 줄여 다시 올려 주세요.`,
    session: '로그인이 풀렸습니다. 새 창에서 로그인한 뒤 다시 시도해 주세요.',
    forbidden: '파일을 올릴 권한이 없습니다.',
    server: `"${name}"을 올리지 못했습니다. 다시 시도해 주세요.`,
  }[code]
  return { ok: false, error: { code, message } }
}

type Attachment = typeof attachments.$inferSelect
const fileUrl = (id: string, version?: 'thumb' | 'full') => `/api/files/${id}${version ? `?v=${version}` : ''}`

export function toPhoto(row: Pick<Attachment, 'id' | 'width' | 'height' | 'alt'>, fallbackAlt: string): Photo {
  const width = row.width ?? 1
  const height = row.height ?? 1
  const scale = Math.min(1, 640 / Math.max(width, height))
  const alt = row.alt || fallbackAlt
  return {
    id: row.id,
    full: { src: fileUrl(row.id, 'full'), width, height, alt },
    thumb: { src: fileUrl(row.id, 'thumb'), width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)), alt },
  }
}
export const toFileRef = (row: Attachment): FileRef =>
  ({ id: row.id, name: row.originalName, ext: extensionOf(row.originalName), size: row.size, href: fileUrl(row.id) })
export function toUploaded(row: Attachment): UploadedFile {
  const common = { id: row.id, name: row.originalName, size: row.size }
  return row.kind === 'image'
    ? { kind: 'image', ...common, alt: row.alt, photo: toPhoto(row, row.originalName) }
    : { kind: 'document', ...common, href: fileUrl(row.id) }
}

/** ① 권한, 확장자, 크기를 확인하고 올릴 주소를 만든다. */
export async function prepareUpload(ctx: Ctx, store: FileStore, input: { name: string; size: number; imageOnly: boolean }): Promise<Prepared> {
  const { db, actor, now } = ctx
  if (!actor) return fileFailure('session')
  if (!canUpload(actor)) return fileFailure('forbidden')
  // 경로와 제어 문자를 없앤 이름만 저장한다.
  const name = input.name.normalize('NFC').replace(/^.*[\\/]/, '').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(-150)
  const ext = extensionOf(name)
  if (['heic', 'heif'].includes(ext)) return fileFailure('heic')
  if (['mp4', 'mov', 'avi', 'mkv', 'webm', 'wmv', 'm4v', '3gp'].includes(ext)) return fileFailure('video')
  const image = IMAGE_EXT.includes(ext)
  const mime = image ? 'image/webp' : documentMime(ext)
  if (!mime || (input.imageOnly && !image)) return fileFailure('type', name)
  if (!Number.isInteger(input.size) || input.size < 1) return fileFailure('server', name)
  if (input.size > LIMITS.fileMaxBytes) return fileFailure('size', name)

  await purgeExpired(db, store, now)
  const [waiting] = await db.select({ n: count() }).from(attachments).where(and(eq(attachments.uploaderId, actor.id), gt(attachments.purgeAfter, now)))
  if (waiting!.n >= MAX_UNATTACHED) return fileFailure('server', name)

  const [row] = await db.insert(attachments).values({
    uploaderId: actor.id, kind: image ? 'image' : 'document', originalName: name, mime, size: input.size,
    purgeAfter: new Date(now.getTime() + KEEP_MS), createdAt: now,
  }).returning({ id: attachments.id })
  return { ok: true, id: row!.id, target: await store.uploadTarget(row!.id) }
}

const pendingUpload = async ({ db, actor, now }: Ctx, id: string) => {
  if (!actor || !canUpload(actor) || !isUuid(id)) return null
  const [row] = await db.select().from(attachments)
    .where(and(eq(attachments.id, id), eq(attachments.uploaderId, actor.id), gt(attachments.purgeAfter, now)))
  return row ?? null
}

/** 개발용 업로드 라우트에서 쓴다. 운영에서는 저장소의 서명 주소가 이 일을 한다. */
export async function canReceive(ctx: Ctx, id: string): Promise<boolean> {
  const row = await pendingUpload(ctx, id)
  return row !== null && !row.ready
}

/** ③ 실제 내용을 검사하고, 검사한 바이트를 최종 위치에 다시 쓴다. */
export async function finishUpload(ctx: Ctx, store: FileStore, id: string): Promise<Finished> {
  const { db, actor } = ctx
  if (!actor) return fileFailure('session')
  if (!canUpload(actor)) return fileFailure('forbidden')
  const row = await pendingUpload(ctx, id)
  if (!row) return fileFailure('server', '파일')
  if (row.ready) return { ok: true, file: toUploaded(row) }

  const reject = async (code: FileErrorCode): Promise<FileFailure> => {
    await store.remove(allKeys(id))
    await db.delete(attachments).where(and(eq(attachments.id, id), eq(attachments.ready, false)))
    return fileFailure(code, row.originalName)
  }
  const bytes = await store.read(incomingKey(id), LIMITS.fileMaxBytes)
  if (bytes === 'too-large') return reject('size')
  if (!bytes || bytes.length === 0) return reject('server')

  const keys = finalKeys(id)
  let saved: Pick<Attachment, 'size' | 'width' | 'height'>
  if (row.kind === 'image') {
    const image = await convertImage(bytes)
    if (!image) return reject(isHeic(bytes) ? 'heic' : 'type')
    await store.put(keys.full, image.full, 'image/webp')
    await store.put(keys.thumb, image.thumb, 'image/webp')
    saved = { size: image.full.length, width: image.width, height: image.height }
  } else {
    if (!isDocument(extensionOf(row.originalName), bytes)) return reject('type')
    await store.put(keys.document, bytes, row.mime)
    saved = { size: bytes.length, width: null, height: null }
  }
  const [done] = await db.update(attachments).set({ ...saved, ready: true }).where(eq(attachments.id, id)).returning()
  await store.remove([incomingKey(id)])
  return done ? { ok: true, file: toUploaded(done) } : fileFailure('server', row.originalName)
}

export type Download = { id: string; key: string; version: string; mime: string; name: string; inline: boolean }

/** 볼 수 없는 파일과 없는 파일을 구별하지 않고 null을 준다. */
export async function findDownload({ db, actor, now }: Ctx, id: string, wanted: string | null): Promise<Download | null> {
  if (!isUuid(id)) return null
  const [row] = await db.select({ file: attachments, board: boards }).from(attachments)
    .leftJoin(posts, eq(posts.id, attachments.postId)).leftJoin(boards, eq(boards.id, posts.boardId)).where(eq(attachments.id, id))
  if (!row || !canReadFile(actor, row.file, row.board, now)) return null
  const { file } = row
  if (file.kind === 'document') {
    return { id, key: finalKeys(id).document, version: 'document', mime: file.mime, name: file.originalName, inline: false }
  }
  const version = wanted === 'thumb' ? 'thumb' : 'full'
  return { id, key: finalKeys(id)[version], version, mime: 'image/webp', name: file.originalName, inline: true }
}

export type FileChoice = { id: string; alt: string }
export function parseFileChoices(json: string): FileChoice[] | null {
  let value: unknown
  try {
    value = JSON.parse(json || '[]')
  } catch {
    return null
  }
  if (!Array.isArray(value) || value.length > LIMITS.filesPerPost) return null
  const seen = new Set<string>()
  const choices: FileChoice[] = []
  for (const item of value as unknown[]) {
    const { id, alt = '' } = (item ?? {}) as { id?: unknown; alt?: unknown }
    if (typeof id !== 'string' || typeof alt !== 'string' || !isUuid(id) || seen.has(id)) return null
    seen.add(id)
    choices.push({ id, alt: Array.from(alt.replace(/[\0\s]+/g, ' ').trim()).slice(0, LIMITS.altMax).join('') })
  }
  return choices
}

type Owner = { postId: number } | { settingSlot: 'logo' | 'about' }
export class FileChoiceError extends Error {}

/**
 * 고른 파일을 글이나 교회 정보에 붙이고, 빠진 파일은 떼어 지울 차례로 돌린다. 트랜잭션 안에서 부른다.
 * 내가 올려 아직 붙이지 않은 파일이거나, 이미 이 주인에게 붙은 파일만 받는다.
 */
export async function attachFiles(tx: Db, actorId: string, owner: Owner, choices: FileChoice[], now: Date): Promise<{ kinds: Attachment['kind'][]; removed: string[] }> {
  const mine = 'postId' in owner ? eq(attachments.postId, owner.postId) : eq(attachments.settingSlot, owner.settingSlot)
  const current = await tx.select({ id: attachments.id }).from(attachments).where(mine).for('update')
  const kept = new Set(choices.map((choice) => choice.id))
  const removed = current.map((row) => row.id).filter((id) => !kept.has(id))
  await detach(tx, removed, now)

  const kinds: Attachment['kind'][] = []
  const already = new Set(current.map((row) => row.id))
  for (const [sortOrder, { id, alt }] of choices.entries()) {
    const allowed = already.has(id)
      ? mine
      : and(eq(attachments.uploaderId, actorId), eq(attachments.ready, true), gt(attachments.purgeAfter, now), isNull(attachments.postId), isNull(attachments.settingSlot))
    const [row] = await tx.update(attachments).set({ ...owner, alt, sortOrder, purgeAfter: null })
      .where(and(eq(attachments.id, id), allowed)).returning({ kind: attachments.kind })
    if (!row) throw new FileChoiceError()
    kinds.push(row.kind)
  }
  return { kinds, removed }
}

const detach = async (tx: Db, ids: string[], now: Date) => {
  if (ids.length) await tx.update(attachments).set({ postId: null, settingSlot: null, purgeAfter: now }).where(inArray(attachments.id, ids))
}

export async function detachPostFiles(tx: Db, postId: number, now: Date): Promise<string[]> {
  const rows = await tx.update(attachments).set({ postId: null, purgeAfter: now }).where(eq(attachments.postId, postId)).returning({ id: attachments.id })
  return rows.map((row) => row.id)
}

/** 저장소에서 지운 뒤에만 행을 지운다. 실패하면 행이 남아 다음에 다시 시도한다. */
export async function purge(db: Db, store: FileStore, ids: string[], now: Date): Promise<void> {
  for (const id of ids) {
    try {
      await store.remove(allKeys(id))
      await db.delete(attachments).where(and(eq(attachments.id, id), lte(attachments.purgeAfter, now)))
    } catch {
      console.error(`첨부 ${id}를 지우지 못했습니다. 다음 정리 때 다시 시도합니다.`)
    }
  }
}

export async function purgeExpired(db: Db, store: FileStore, now: Date): Promise<void> {
  const rows = await db.select({ id: attachments.id }).from(attachments).where(lte(attachments.purgeAfter, now))
    .orderBy(asc(attachments.purgeAfter)).limit(20)
  await purge(db, store, rows.map((row) => row.id), now)
}
