import { and, asc, count, eq, ilike, inArray, ne, or } from 'drizzle-orm'
import {
  LIMITS, type Access, type AdminBoard, type AdminBoardRow, type AdminHome, type AdminMember, type AdminMembers, type AdminSettings,
  type FormResult, type ResetLinkResult, type Weekday, type Worship,
} from '@/lib/contracts'
import type { Ctx } from '@/lib/context'
import { sanitize } from '@/lib/content/sanitize'
import { emptyToBlank } from '@/lib/content/text'
import { newToken, sha256 } from '@/lib/auth/tokens'
import type { Mutation } from '@/lib/boards/service'
import { listBoards, type Board } from '@/lib/boards/rows'
import type { Db } from '@/lib/db/client'
import { boards, comments, passwordResets, posts, users } from '@/lib/db/schema'
import { denied, Errors, forbidden, invalid, isUuid, line, notFound, parseId, SAVED, text } from '@/lib/form'
import { canAdmin, canChangeRole, type Actor, type MemberRole } from '@/lib/permissions'
import { attachFiles, FileChoiceError, parseFileChoices, toUploaded } from '@/lib/storage/files'
import { readSettingFiles, readSettings, writeSettings, type Settings } from '@/lib/site/settings'

const PAGE = 30
const NO_USER = '회원을 찾을 수 없습니다. 이미 처리되었을 수 있습니다.'
const blocked = (actor: Actor): { access: 'login' | 'pending' | 'forbidden' } =>
  ({ access: actor === null ? 'login' : actor.role === 'pending' ? 'pending' : 'forbidden' })
const guard = async <T>({ actor }: Ctx, load: () => Promise<T>): Promise<Access<T>> =>
  canAdmin(actor) ? { access: 'ok', data: await load() } : blocked(actor)

export const getAdminHome = (ctx: Ctx) => guard<AdminHome>(ctx, async () => {
  const [pending] = await ctx.db.select({ n: count() }).from(users).where(eq(users.role, 'pending'))
  const { hero, worship, contact, about, welcome, privacy } = await readSettings(ctx.db)
  const settings: [string, boolean][] = [
    ['첫 화면 문장', !hero.line1], ['예배 시간', worship.items.length === 0], ['주소', !contact.address], ['연락처', !contact.phone && !contact.email],
    ['교회 소개글', !about.introHtml], ['담임목사 이름과 인사말', !about.pastorName || !about.pastorGreetingHtml], ['처음 오신 분 안내', !welcome.html],
    ['개인정보 처리방침', !privacy.html], ['가입 동의 문구', !privacy.consentText],
  ]
  return {
    pendingCount: pending!.n,
    missing: [
      ...settings.filter(([, empty]) => empty).map(([label]) => ({ label, href: '/admin/settings' })),
      ...(await listBoards(ctx)).filter((board) => board.introPublic && !board.introHtml)
        .map((board) => ({ label: `${board.name} 소개글`, href: `/admin/boards/${board.slug}` })),
    ],
  }
})

/** 이 가운데 글이나 댓글이 남아 있는 사람 */
async function writersAmong(db: Db, ids: string[]): Promise<Set<string | null>> {
  if (!ids.length) return new Set()
  const wrote = await db.selectDistinct({ id: posts.authorId }).from(posts).where(inArray(posts.authorId, ids))
  const commented = await db.selectDistinct({ id: comments.authorId }).from(comments).where(inArray(comments.authorId, ids))
  return new Set([...wrote, ...commented].map((row) => row.id))
}

export const getAdminMembers = (ctx: Ctx, q: { page?: string; q?: string }) => guard<AdminMembers>(ctx, async () => {
  const columns = { id: users.id, name: users.name, email: users.email, role: users.role, createdAt: users.createdAt }
  const query = (q.q ?? '').replaceAll('\0', '').trim().slice(0, 100)
  const like = `%${query.replace(/[\\%_]/g, '\\$&')}%`
  const where = and(ne(users.role, 'pending'), query ? or(ilike(users.name, like), ilike(users.email, like)) : undefined)
  const [total] = await ctx.db.select({ n: count() }).from(users).where(where)
  const totalPages = Math.max(1, Math.ceil(total!.n / PAGE))
  const page = Math.min(parseId(q.page ?? '') ?? 1, totalPages)
  const pending = await ctx.db.select(columns).from(users).where(eq(users.role, 'pending')).orderBy(asc(users.createdAt)).limit(200)
  const members = await ctx.db.select(columns).from(users).where(where).orderBy(asc(users.name), asc(users.id)).limit(PAGE).offset((page - 1) * PAGE)
  const writers = await writersAmong(ctx.db, [...pending, ...members].map((row) => row.id))
  const toMember = (row: (typeof pending)[number]): AdminMember =>
    ({ ...row, createdAt: row.createdAt.toISOString(), isSelf: row.id === ctx.actor!.id, hasWritten: writers.has(row.id) })
  return {
    pending: pending.map(toMember),
    members: {
      items: members.map(toMember),
      page, totalPages,
    },
    ...(query && { query }),
  }
})

/**
 * 회원을 바꾸는 작업은 모두 관리자 행을 먼저 잠그고, 요청한 사람이 지금도 관리자인지 다시 본다.
 * 두 관리자가 동시에 서로를 내려도 한 명은 남는다.
 */
async function changeMember(
  { db, actor }: Ctx, userId: string, work: (tx: Db, target: { id: string; name: string; role: MemberRole }) => Promise<FormResult>,
): Promise<FormResult> {
  if (!canAdmin(actor)) return denied(actor)
  if (!isUuid(userId)) return notFound(NO_USER)
  if (!canChangeRole(actor, userId)) return forbidden('자기 계정은 여기에서 바꿀 수 없습니다.')
  return db.transaction(async (tx) => {
    const admins = await tx.select({ id: users.id }).from(users).where(eq(users.role, 'admin')).orderBy(asc(users.id)).for('update')
    if (!admins.some((admin) => admin.id === actor!.id)) return forbidden()
    const [target] = await tx.select({ id: users.id, name: users.name, role: users.role }).from(users).where(eq(users.id, userId)).for('update')
    return target ? work(tx, target) : notFound(NO_USER)
  })
}

export const approveMember = (ctx: Ctx, form: FormData) => changeMember(ctx, text(form, 'userId'), async (tx, target) => {
  if (target.role !== 'pending') return { ok: true, message: `${target.name} 님은 이미 승인되었습니다.` }
  await tx.update(users).set({ role: 'member', approvedAt: ctx.now }).where(eq(users.id, target.id))
  return { ok: true, message: `${target.name} 님을 승인했습니다.` }
})

export const rejectMember = (ctx: Ctx, form: FormData) => changeMember(ctx, text(form, 'userId'), async (tx, target) => {
  if (target.role !== 'pending') return forbidden('승인된 회원은 거절할 수 없습니다.')
  if ((await writersAmong(tx, [target.id])).size) return forbidden('글이나 댓글을 쓴 적이 있는 회원입니다. 계정을 지우려면 "계정 삭제"를 눌러 주세요.')
  await tx.delete(users).where(eq(users.id, target.id))
  return { ok: true, message: `${target.name} 님의 가입 신청을 거절했습니다.` }
})

export const changeRole = (ctx: Ctx, form: FormData) => changeMember(ctx, text(form, 'userId'), async (tx, target) => {
  const role = text(form, 'role')
  if (role !== 'pending' && role !== 'member' && role !== 'editor' && role !== 'admin') {
    return { ok: false, message: '역할을 골라 주세요.', fieldErrors: { role: '역할을 골라 주세요.' } }
  }
  await tx.update(users).set({ role, ...(target.role === 'pending' && role !== 'pending' && { approvedAt: ctx.now }) }).where(eq(users.id, target.id))
  if (role === 'pending') await tx.delete(passwordResets).where(eq(passwordResets.userId, target.id))
  return { ok: true, message: `${target.name} 님의 역할을 바꿨습니다.` }
})

/** 글과 댓글은 남고 글쓴이만 비워진다(테이블의 set null). 세션은 함께 지워진다. */
export const deleteMember = (ctx: Ctx, form: FormData) => changeMember(ctx, text(form, 'userId'), async (tx, target) => {
  await tx.delete(users).where(eq(users.id, target.id))
  return { ok: true, message: `${target.name} 님의 계정을 삭제했습니다.` }
})

export async function createResetLink(ctx: Ctx, userId: string, siteUrl: string): Promise<ResetLinkResult> {
  const { db, actor, now } = ctx
  const fail = (result: FormResult) => ({ ...result, ok: false as const })
  if (!canAdmin(actor)) return fail(denied(actor))
  const [target] = isUuid(userId) ? await db.select({ id: users.id }).from(users).where(eq(users.id, userId)) : []
  if (!target) return fail(notFound(NO_USER))
  const token = newToken()
  const row = { tokenHash: sha256(token), createdBy: actor!.id, createdAt: now, expiresAt: new Date(now.getTime() + LIMITS.resetHours * 3_600_000) }
  await db.insert(passwordResets).values({ ...row, userId }).onConflictDoUpdate({ target: passwordResets.userId, set: row })
  return { ok: true, url: new URL(`/reset/${token}`, siteUrl).href, expiresAt: row.expiresAt.toISOString() }
}

const toBoardRow = (board: Board): AdminBoardRow => ({
  slug: board.slug, name: board.name, group: board.group, read: board.readAccess, write: board.writeAccess, hasIntro: board.introHtml !== '',
})
export const getAdminBoards = (ctx: Ctx) => guard<AdminBoardRow[]>(ctx, async () => (await listBoards(ctx)).map(toBoardRow))
export async function getAdminBoard(ctx: Ctx, slug: string): Promise<Access<AdminBoard>> {
  if (!canAdmin(ctx.actor)) return blocked(ctx.actor)
  const [board] = await ctx.db.select().from(boards).where(eq(boards.slug, slug))
  if (!board) return { access: 'notfound' }
  return {
    access: 'ok',
    data: { ...toBoardRow(board), layout: board.layout, introHtml: board.introHtml, templateHtml: board.templateHtml, ...(board.templateYear !== null && { templateYear: board.templateYear }) },
  }
}

const HTML_MAX = 100_000
const html = (form: FormData, name: string, errors: Errors): string => {
  const value = emptyToBlank(sanitize(text(form, name)))
  if (value.length > HTML_MAX) errors.add(name, '내용이 너무 깁니다. 줄여 주세요.')
  return value
}

export async function saveBoard({ db, actor, now }: Ctx, form: FormData): Promise<FormResult> {
  if (!canAdmin(actor)) return denied(actor)
  const [board] = await db.select().from(boards).where(eq(boards.slug, text(form, 'slug')))
  if (!board) return notFound('게시판을 찾을 수 없습니다.')
  const errors = new Errors()
  const name = line(form, 'name')
  if (!name) errors.add('name', '게시판 이름을 적어 주세요.')
  else if (Array.from(name).length > 40) errors.add('name', '게시판 이름은 40자까지 적을 수 있습니다.')
  const introHtml = html(form, 'introHtml', errors)
  let template = {}
  if (board.layout === 'yearly') {
    const yearText = text(form, 'templateYear')
    if (yearText && !/^20\d\d$/.test(yearText)) errors.add('templateYear', '서식 연도를 다시 적어 주세요. 예: 2027')
    template = { templateHtml: html(form, 'templateHtml', errors), templateYear: yearText ? Number(yearText) : null }
  }
  if (errors.any) return invalid(errors)
  await db.update(boards).set({ name, introHtml, ...template, updatedAt: now }).where(eq(boards.id, board.id))
  return SAVED
}

export const getAdminSettings = (ctx: Ctx) => guard<AdminSettings>(ctx, async () => {
  const { hero, worship, contact, about, welcome, privacy } = await readSettings(ctx.db)
  const files = await readSettingFiles(ctx.db)
  return {
    hero, worship: worship.items, contact, about, welcomeHtml: welcome.html, privacyHtml: privacy.html, consentText: privacy.consentText,
    ...(files.logo && { logo: toUploaded(files.logo) }), photos: files.photos.map(toUploaded),
  }
})

function parseWorship(json: string, errors: Errors): Worship[] {
  let value: unknown
  try {
    value = JSON.parse(json || '[]')
  } catch {
    value = null
  }
  if (!Array.isArray(value) || value.length > 20) {
    errors.add('worship', '예배 시간을 다시 확인해 주세요.')
    return []
  }
  const clean = (input: unknown) => (typeof input === 'string' ? input.replace(/[\0\s]+/g, ' ').trim() : '')
  const items = (value as Record<string, unknown>[]).map((item, index) => {
    // 요일은 고르지 않아도 된다. 모르면 저장하지 않는다.
    const weekday = item?.weekday ?? ''
    const known = Number.isInteger(weekday) && (weekday as number) >= 0 && (weekday as number) <= 6
    if (weekday !== '' && !known) errors.add(`worship.${index}.weekday`, '요일을 다시 골라 주세요.')
    const row: Worship = { name: clean(item?.name), time: clean(item?.time), place: clean(item?.place), isPrimary: item?.isPrimary === true, ...(known && { weekday: weekday as Weekday }) }
    if (!row.name) errors.add(`worship.${index}.name`, '예배 이름을 적어 주세요.')
    if (!row.time) errors.add(`worship.${index}.time`, '예배 시간을 적어 주세요.')
    for (const key of ['name', 'time', 'place'] as const) if (row[key].length > 100) errors.add(`worship.${index}.${key}`, '100자까지 적을 수 있습니다.')
    return row
  })
  if (items.filter((item) => item.isPrimary).length > 1) errors.add('worship', '대표 예배는 하나만 골라 주세요.')
  return items
}

export async function saveSettings({ db, actor, now }: Ctx, form: FormData): Promise<Mutation> {
  if (!canAdmin(actor)) return { result: denied(actor) }
  const errors = new Errors()
  const short = (name: string, max: number) => {
    const value = line(form, name)
    if (Array.from(value).length > max) errors.add(name, `${max}자까지 적을 수 있습니다.`)
    return value
  }
  // 첫 화면의 소개 문장과 말씀은 줄을 나눠 적는다.
  const lines = (name: string, max: number) => {
    const value = text(form, name).split(/\r\n?|\n/).map((part) => part.replace(/\s+/g, ' ').trim()).join('\n').trim()
    if (Array.from(value).length > max) errors.add(name, `${max}자까지 적을 수 있습니다.`)
    return value
  }
  const next: Settings = {
    hero: {
      line1: short('heroLine1', LIMITS.heroLineMax), line2: short('heroLine2', LIMITS.heroLineMax), intro: lines('heroIntro', 200),
      verse: lines('verse', 300), verseRef: short('verseRef', 50),
    },
    worship: { items: parseWorship(text(form, 'worship'), errors) },
    contact: { address: short('address', 200), phone: short('phone', 30), email: short('email', 254), mapUrl: short('mapUrl', 500) },
    about: { introHtml: html(form, 'introHtml', errors), pastorName: short('pastorName', 40), pastorGreetingHtml: html(form, 'pastorGreetingHtml', errors) },
    welcome: { html: html(form, 'welcomeHtml', errors) },
    privacy: { html: html(form, 'privacyHtml', errors), consentText: text(form, 'consentText').trim(), updatedAt: '' },
  }
  const { contact, privacy } = next
  if (contact.phone && !/^[0-9+()\- ]{7,}$/.test(contact.phone)) errors.add('phone', '전화번호를 다시 확인해 주세요. 예: 02-000-0000')
  if (contact.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email)) errors.add('email', '이메일 주소를 다시 확인해 주세요. 예: name@example.com')
  if (contact.mapUrl && !(URL.canParse(contact.mapUrl) && new URL(contact.mapUrl).protocol === 'https:')) {
    errors.add('mapUrl', '지도 주소를 다시 확인해 주세요. https:// 로 시작해야 합니다.')
  }
  if (privacy.consentText.length > 5000) errors.add('consentText', '5000자까지 적을 수 있습니다.')
  const logoId = text(form, 'logo')
  if (logoId && !isUuid(logoId)) errors.add('logo', '로고를 다시 올려 주세요.')
  const photos = parseFileChoices(text(form, 'photos'))
  if (!photos) errors.add('photos', '사진을 다시 확인해 주세요.')
  if (errors.any) return { result: invalid(errors) }

  try {
    return await db.transaction(async (tx) => {
      const before = await readSettings(tx)
      privacy.updatedAt = before.privacy.html === privacy.html ? before.privacy.updatedAt : now.toISOString()
      const logo = await attachFiles(tx, actor!.id, { settingSlot: 'logo' }, logoId ? [{ id: logoId, alt: '' }] : [], now)
      const about = await attachFiles(tx, actor!.id, { settingSlot: 'about' }, photos!, now)
      if ([...logo.kinds, ...about.kinds].some((kind) => kind !== 'image')) throw new FileChoiceError()
      await writeSettings(tx, next, now)
      return { result: SAVED, removedFiles: [...logo.removed, ...about.removed] }
    })
  } catch (error) {
    if (!(error instanceof FileChoiceError)) throw error
    errors.add('photos', '쓸 수 없는 사진이 있습니다. 빼고 다시 올려 주세요.')
    return { result: invalid(errors) }
  }
}
