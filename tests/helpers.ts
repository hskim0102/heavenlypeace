import { randomUUID } from 'node:crypto'
import { PGlite } from '@electric-sql/pglite'
import { sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'
import { afterAll, beforeAll, beforeEach } from 'vitest'
import type { Ctx } from '@/lib/context'
import type { Role } from '@/lib/contracts'
import type { Db } from '@/lib/db/client'
import * as schema from '@/lib/db/schema'
import { sanitize } from '@/lib/content/sanitize'
import { toText } from '@/lib/content/text'
import type { FileStore } from '@/lib/storage/store'
import { incomingKey } from '@/lib/storage/store'
import { finishUpload, prepareUpload } from '@/lib/storage/files'
import type { MemberRole } from '@/lib/permissions'
import { seedBoards } from '@/scripts/seed-boards'

export const NOW = new Date('2026-12-29T03:00:00Z') // 한국 시간 화요일 정오
export const ROLES: Role[] = ['guest', 'pending', 'member', 'editor', 'admin']

/** 파일마다 메모리 DB 하나를 만들고, 시험마다 비운다. */
export function setup() {
  let client: PGlite
  const state = {} as { db: Db; people: Record<MemberRole | 'other', string>; as: (who: Role | 'other', now?: Date) => Ctx }
  beforeAll(async () => {
    client = await PGlite.create()
    const db = drizzle({ client, schema, casing: 'snake_case' })
    await migrate(db, { migrationsFolder: './drizzle' })
    state.db = db as unknown as Db
    state.as = (who, now = NOW) => ({
      db: state.db, now, actor: who === 'guest' ? null : { id: state.people[who], role: who === 'other' ? 'member' : who },
    })
  })
  beforeEach(async () => {
    await state.db.execute(sql`truncate users, sessions, password_resets, login_attempts, boards, posts, comments, attachments, events, site_settings restart identity cascade`)
    await seedBoards(state.db)
    state.people = {
      pending: await addUser(state.db, 'pending', '이름대기'), member: await addUser(state.db, 'member', '이름교인'),
      editor: await addUser(state.db, 'editor', '이름편집'), admin: await addUser(state.db, 'admin', '이름관리'), other: await addUser(state.db, 'member', '이름다른'),
    }
  })
  afterAll(() => client.close())
  return state
}

export async function addUser(db: Db, role: MemberRole, name: string, passwordHash = 'x', createdAt = NOW): Promise<string> {
  const [row] = await db.insert(schema.users).values({ role, name, email: `${randomUUID()}@example.com`, passwordHash, consentedAt: createdAt, createdAt })
    .returning({ id: schema.users.id })
  return row!.id
}

type NewPost = Partial<typeof schema.posts.$inferInsert> & { html?: string }
export async function addPost(db: Db, slug: string, authorId: string, { html = '<p>비밀본문</p>', ...values }: NewPost = {}): Promise<number> {
  const [board] = await db.select().from(schema.boards).where(sql`slug = ${slug}`)
  const bodyHtml = sanitize(html)
  const [row] = await db.insert(schema.posts).values({
    boardId: board!.id, authorId, submissionKey: randomUUID(), title: '비밀제목', bodyHtml, bodyText: toText(bodyHtml), createdAt: NOW, ...values,
  }).returning({ id: schema.posts.id })
  return row!.id
}

export function form(values: Record<string, string>): FormData {
  const data = new FormData()
  for (const [name, value] of Object.entries(values)) data.set(name, value)
  return data
}
export const postForm = (slug: string, values: Record<string, string> = {}): FormData =>
  form({ mode: 'create', slug, submissionKey: randomUUID(), title: '제목', bodyHtml: '<p>본문</p>', youtubeUrl: '', files: '[]', ...values })

export class MemoryStore implements FileStore {
  files = new Map<string, Buffer>()
  failRemove = false
  async uploadTarget(id: string) { return { url: `memory:${id}`, headers: {} } }
  async put(key: string, bytes: Uint8Array) { this.files.set(key, Buffer.from(bytes)) }
  async read(key: string, max: number) {
    const bytes = this.files.get(key)
    return !bytes ? null : bytes.length > max ? 'too-large' as const : bytes
  }
  async open(key: string) {
    const bytes = this.files.get(key)
    return bytes ? { size: bytes.length, stream: new Blob([new Uint8Array(bytes)]).stream() } : null
  }
  async remove(keys: string[]) {
    if (this.failRemove) throw new Error('저장소 고장')
    for (const key of keys) this.files.delete(key)
  }
}

export const PDF = Buffer.from('%PDF-1.7\n시험')
export async function upload(ctx: Ctx, store: MemoryStore, name: string, bytes: Buffer, size = bytes.length) {
  const prepared = await prepareUpload(ctx, store, { name, size, imageOnly: false })
  if (!prepared.ok) return prepared
  await store.put(incomingKey(prepared.id), bytes)
  return finishUpload(ctx, store, prepared.id)
}
export async function uploadOk(ctx: Ctx, store: MemoryStore, name: string, bytes: Buffer): Promise<string> {
  const result = await upload(ctx, store, name, bytes)
  if (!result.ok) throw new Error(result.error.code)
  return result.file.id
}
