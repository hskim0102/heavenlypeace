import { sql } from 'drizzle-orm'
import { boolean, check, date, index, integer, jsonb, pgEnum, pgTable, text, time, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core'

const at = () => timestamp({ withTimezone: true })

export const userRole = pgEnum('user_role', ['pending', 'member', 'editor', 'admin'])
export const readAccess = pgEnum('read_access', ['public', 'member'])
export const writeAccess = pgEnum('write_access', ['member', 'editor', 'admin'])
export const boardGroup = pgEnum('board_group', ['about', 'word', 'practice', 'together', 'nanum'])
export const boardLayout = pgEnum('board_layout', ['list', 'album', 'yearly'])
export const fileKind = pgEnum('file_kind', ['image', 'document'])

export const users = pgTable('users', {
  id: uuid().primaryKey().defaultRandom(),
  name: text().notNull(),
  email: text().notNull(), // 앞뒤 공백을 없애고 소문자로 바꿔 저장
  passwordHash: text().notNull(),
  role: userRole().notNull().default('pending'),
  consentedAt: at().notNull(),
  approvedAt: at(),
  createdAt: at().notNull().defaultNow(),
}, (t) => [
  uniqueIndex('users_email_uq').on(t.email),
  index('users_role_idx').on(t.role, t.createdAt),
  check('users_email_lower', sql`${t.email} = lower(${t.email})`),
  check('users_name_len', sql`char_length(${t.name}) between 1 and 40`),
]).enableRLS()

export const sessions = pgTable('sessions', {
  tokenHash: text().primaryKey(), // sha256(토큰). 토큰 원문은 저장하지 않음
  userId: uuid().notNull().references(() => users.id, { onDelete: 'cascade' }),
  createdAt: at().notNull().defaultNow(),
  lastSeenAt: at().notNull().defaultNow(),
  expiresAt: at().notNull(), // 만든 때 + 90일
}, (t) => [index('sessions_user_idx').on(t.userId), index('sessions_expires_idx').on(t.expiresAt)]).enableRLS()

export const passwordResets = pgTable('password_resets', {
  tokenHash: text().primaryKey(),
  userId: uuid().notNull().references(() => users.id, { onDelete: 'cascade' }),
  createdBy: uuid().references(() => users.id, { onDelete: 'set null' }),
  createdAt: at().notNull().defaultNow(),
  expiresAt: at().notNull(),
}, (t) => [uniqueIndex('password_resets_user_uq').on(t.userId)]).enableRLS() // 한 사람에 하나: 새로 만들면 이전 것은 무효

export const loginAttempts = pgTable('login_attempts', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  bucket: text().notNull(), // sha256('login:이메일:IP') 등. 원문은 저장하지 않음
  createdAt: at().notNull().defaultNow(),
}, (t) => [index('login_attempts_bucket_idx').on(t.bucket, t.createdAt)]).enableRLS()

export const boards = pgTable('boards', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  slug: text().notNull(),
  group: boardGroup().notNull(),
  sortOrder: integer().notNull(),
  name: text().notNull(),
  introHtml: text().notNull().default(''),
  introPublic: boolean().notNull(),
  readAccess: readAccess().notNull(),
  writeAccess: writeAccess().notNull(),
  commentsEnabled: boolean().notNull(),
  layout: boardLayout().notNull().default('list'),
  prefixes: text().array().notNull().default(sql`'{}'::text[]`),
  templateHtml: text().notNull().default(''),
  templateYear: integer(),
  updatedAt: at().notNull().defaultNow(),
}, (t) => [
  uniqueIndex('boards_slug_uq').on(t.slug),
  check('boards_public_intro', sql`${t.readAccess} <> 'public' or ${t.introPublic}`),
  check('boards_public_no_comments', sql`${t.readAccess} <> 'public' or not ${t.commentsEnabled}`),
]).enableRLS()

export const posts = pgTable('posts', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  boardId: integer().notNull().references(() => boards.id, { onDelete: 'restrict' }),
  authorId: uuid().references(() => users.id, { onDelete: 'set null' }), // null이면 "탈퇴한 교인"
  submissionKey: uuid().notNull(), // 두 번 눌러도 글 하나
  title: text().notNull(),
  bodyHtml: text().notNull(), // 정제된 HTML만
  bodyText: text().notNull(), // 검색과 요약용 글자
  prefix: text(),
  year: integer(),
  youtubeId: text(),
  isPinned: boolean().notNull().default(false),
  viewCount: integer().notNull().default(0),
  createdAt: at().notNull().defaultNow(),
  editedAt: at(),
}, (t) => [
  uniqueIndex('posts_submission_uq').on(t.submissionKey),
  index('posts_board_idx').on(t.boardId, t.isPinned, t.createdAt.desc(), t.id.desc()),
  index('posts_recent_idx').on(t.createdAt.desc(), t.id.desc()),
  index('posts_year_idx').on(t.boardId, t.year),
  check('posts_title_len', sql`char_length(${t.title}) between 1 and 200`),
  check('posts_youtube_id', sql`${t.youtubeId} is null or ${t.youtubeId} ~ '^[A-Za-z0-9_-]{11}$'`),
]).enableRLS()

export const comments = pgTable('comments', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  postId: integer().notNull().references(() => posts.id, { onDelete: 'cascade' }),
  authorId: uuid().references(() => users.id, { onDelete: 'set null' }),
  body: text().notNull(), // 서식 없는 글자
  createdAt: at().notNull().defaultNow(),
  editedAt: at(),
}, (t) => [
  index('comments_post_idx').on(t.postId, t.id),
  check('comments_body_len', sql`char_length(${t.body}) between 1 and 2000`),
]).enableRLS()

export const attachments = pgTable('attachments', {
  id: uuid().primaryKey().defaultRandom(),
  uploaderId: uuid().references(() => users.id, { onDelete: 'set null' }),
  postId: integer().references(() => posts.id, { onDelete: 'restrict' }), // 글을 지울 때 먼저 떼어 낸다
  settingSlot: text(), // 'logo' | 'about'. 교회 정보 사진
  kind: fileKind().notNull(),
  ready: boolean().notNull().default(false), // 검증을 마쳐야 true
  originalName: text().notNull(),
  mime: text().notNull(),
  size: integer().notNull(),
  width: integer(),
  height: integer(),
  alt: text().notNull().default(''),
  sortOrder: integer().notNull().default(0),
  purgeAfter: at(), // 붙지 않은 파일을 지울 때. 글에 붙으면 null
  createdAt: at().notNull().defaultNow(),
}, (t) => [
  index('attachments_post_idx').on(t.postId, t.sortOrder),
  index('attachments_purge_idx').on(t.purgeAfter),
  check('attachments_size', sql`${t.size} between 1 and 20971520`),
  check('attachments_slot', sql`${t.settingSlot} is null or ${t.settingSlot} in ('logo', 'about')`),
  check('attachments_owner', sql`num_nonnulls(${t.postId}, ${t.settingSlot}, ${t.purgeAfter}) = 1`),
]).enableRLS()

export const events = pgTable('events', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  title: text().notNull(),
  startDate: date({ mode: 'string' }).notNull(), // 한국 날짜 그대로
  startTime: time(), // null이면 하루 종일
  endDate: date({ mode: 'string' }).notNull(),
  endTime: time(),
  place: text().notNull().default(''),
  description: text().notNull().default(''), // 서식 없는 글자
  visibility: readAccess().notNull().default('member'),
  createdAt: at().notNull().defaultNow(),
}, (t) => [
  index('events_range_idx').on(t.startDate, t.endDate),
  check('events_title_len', sql`char_length(${t.title}) between 1 and 100`),
  check('events_order', sql`${t.endDate} > ${t.startDate} or (${t.endDate} = ${t.startDate} and (${t.endTime} is null or ${t.endTime} >= ${t.startTime}))`),
  check('events_time', sql`${t.startTime} is not null or ${t.endTime} is null`),
]).enableRLS()

export const siteSettings = pgTable('site_settings', {
  key: text().primaryKey(), // 'hero' | 'worship' | 'contact' | 'about' | 'welcome' | 'privacy'
  value: jsonb().notNull(), // 읽고 쓸 때 key별 zod 스키마로 검사
  updatedAt: at().notNull().defaultNow(),
}, () => []).enableRLS()
