# 01. 개발안과 서버·화면 약속

작성: 개발 담당 · 2026-12-29. 기준 문서와 `03-decisions.md`를 따른다. 퍼블리싱 담당은 **4장(약속)과 10장(파일 소유)** 만 읽어도 작업을 시작할 수 있다.

표시: **[실험]** 은 프로젝트 밖 임시 폴더(Windows, Node 22.15)에서 직접 확인한 것, **[미확인]** 은 아직 확인하지 못한 것이다.

---

## 1. 먼저 답할 것

### 1.1 `03-decisions.md` 2장

| 항목 | 답 |
|---|---|
| 비밀번호 | 10~128자. 문자 종류를 섞으라는 규칙은 두지 않는다. 이메일과 같거나 흔한 비밀번호는 거부한다 |
| 로그인 제한 | 15분 안에 같은 이메일+IP로 5번, 같은 이메일로 20번, 같은 IP로 50번 실패하면 잠근다. 남은 시간은 `retryAfterSec`로 준다. IP 한도가 큰 것은 교회 와이파이를 여럿이 함께 쓰기 때문이다 |
| 가입 제한 | 같은 IP에서 1시간에 10번 |
| 재설정 링크 | 24시간, 한 번만. 새로 만들면 이전 링크는 무효다 |
| HEIC | **받지 않는다.** `sharp` 배포판의 HEIF 입력은 AVIF만 된다 **[실험]**. 문구: "아이폰 HEIC 사진은 올릴 수 없습니다. JPG로 바꿔 올려 주세요." 사진 칸의 `accept`에 JPG·PNG·WebP만 적으면 iOS가 JPG로 바꿔 주는지는 실기기 확인이 필요하다 **[미확인]** |
| 사진 위치 정보 | 지운다. 서버가 WebP로 다시 만들면 EXIF가 사라진다 **[실험]**. **원본 사진은 보관하지 않는다** |
| 20MB와 호스팅 제한 | 브라우저가 저장소로 직접 올리고 서버는 검증만 한다(6.5). Vercel의 요청 본문은 기본 4.5MB까지다 |
| 작은 사진 | 긴 변 640px `thumb`와 2048px `full`을 만들고 가로·세로를 저장한다. 24MP(11MB) 사진 한 장에서 둘을 만드는 데 0.6초 **[실험]** |
| 먼저 올린 첨부 | 글에 붙지 않은 파일은 48시간 뒤 지운다(6.5) |
| 시의 형태 | `stanzas: string[][]`(연 → 줄). 규칙은 4.6 |
| 허용 태그 | `p br strong h2 blockquote ul ol li a[href]`. 편집기와 정제기가 같은 목록을 쓴다 |
| 퍼블 7장 타입 | 받아들이되 바꾼 곳이 있다(4.1) |

### 1.2 다른 담당의 나머지 질문

- **기획 8장 1번**: 모두 둘 수 있다(3장 테이블).
- **기획 8장 6번(가입된 이메일 안내)**: 메일 발송이 없으면 가입 여부를 완전히 숨길 수 없다. 횟수 제한으로 줄이고 남는 위험은 받아들인다. 교인 여부가 민감한 정보일 수 있으므로 총괄이 알고 있어야 한다.
- **기획 8장 7번, 퍼블 6번(로그인 풀림)**: 된다. 서버는 이동시키지 않고 `reason: 'session'`을 준다. 새 창에서 로그인하면 쿠키가 공유되므로 다시 누르면 저장된다.
- **디자인 1번(글자 크기)**: 기기 저장으로 충분하다.
- **디자인 2번(최신글 한 번에)**: 된다. `PostRow`에 모두 들어 있다.
- **디자인 3번(설교 요약)**: 1차에는 본문 앞부분 120자를 쓴다. 따로 쓰는 칸은 확정된 글쓰기 항목에 없다.
- **디자인 5번(다음 주일)**: 한국 시간으로 계산하고, 주일 당일에는 그날을 준다.

### 1.3 결정과 다르게 하거나 덧붙이는 것

| 대상 | 내용 |
|---|---|
| 결정 21(대체 글) | 따른다. 저장할 때 첨부 번호와 함께 받는다 |
| 카페에서 쓰던 원본 사진 | 원본을 남기지 않으므로 앨범을 사진 보관함으로 쓸 수 없다. 위치 정보 삭제를 우선했다. **교회가 알아야 한다** |
| "19개 게시판 × 5역할" 시험(A1) | 그대로 자동화한다 |
| 화면의 권한 없음 상태 코드 | 일반 컴포넌트로 그리므로 HTTP 200이다. 내용은 보내지 않으므로 안전 문제는 없다 |

기술적으로 막히거나 안전하지 않아 거부한 결정은 없다.

---

## 2. 패키지

2026-12-29 npm 레지스트리에서 버전, `peerDependencies`, `engines`를 조회했다(`https://registry.npmjs.org/<패키지>`). 캐럿 없이 고정 버전으로 설치하고 `package-lock.json`을 커밋한다.

| 패키지 | 버전 | 근거 |
|---|---|---|
| `next`, `eslint-config-next` | 16.5.3 | Node 20.9 이상, React 19 지원 |
| `react`, `react-dom` | 19.3.1 | |
| `typescript` | **6.0.3** | 최신은 7.1.2지만 `eslint-config-next`가 `<6.1.0`을 요구한다. 6.0.3으로 타입 검사와 빌드 통과 **[실험]** |
| `@types/node`, `@types/react`, `@types/react-dom` | 22.20.8, 19.3.4, 19.3.0 | Node 22에 맞춤 |
| `drizzle-orm`, `drizzle-kit` | 0.45.4, 0.31.11 | npm `latest`. **공식 문서는 이미 `@rc`(1.0) 기준**이라 import 경로가 다르다. 문서 예제를 그대로 옮기지 않는다 |
| `postgres` | **3.4.12** | 최신 4.4.0도 통과했지만 4.x는 2026-10-29에 나왔고, `drizzle-orm` 0.45.4(2026-10-08)보다 뒤다. 3.4.12는 2026-12-26에 나온 관리 중인 버전이다. 둘 다 마이그레이션, 트랜잭션, 날짜, jsonb, 중복 오류 코드 확인 **[실험]**. Next.js 안에서는 4.4.0만 돌려 봤다 |
| `@electric-sql/pglite`, `@electric-sql/pglite-socket` | 0.4.5, 0.1.5 (PostgreSQL 17.5) | 개발·시험 전용. socket은 pglite 버전을 정확히 맞춰야 한다(7장) |
| `@supabase/supabase-js` | 2.121.0 | 저장소에만 쓴다. Node 22 이상 |
| `zod` | 4.6.7 | 입력 검사 |
| `sanitize-html`, `@types/sanitize-html` | 2.19.0, 2.16.2 | Node 22.12 이상. `isomorphic-dompurify` 4.11.0은 Node 22.22.2 이상이라 지금 환경에 맞지 않는다 |
| `sharp` | 0.35.6 | Next.js가 요구하는 `^0.35.6`과 같다 |
| `@tiptap/react`, `@tiptap/starter-kit`, `@tiptap/pm` | 3.35.3 | MIT, React 19 지원. 세 패키지 버전을 맞춘다 |
| `pretendard` | 1.3.9 | OFL-1.1. 퍼블리싱용 |
| `server-only` | 0.0.1 | |
| `vitest` | 5.1.2 | Node 22.12 이상 |
| `@playwright/test` | 1.66.1 | 흐름 시험 |
| `tsx` | 4.23.16 | 스크립트 실행 |
| `eslint` | 9.39.5 | npm에 지원 종료 표시가 있다. `eslint-config-next`가 쓰는 `eslint-plugin-react`가 9.x까지만 받아 10으로 못 올린다. 개발 도구라 운영에는 영향이 없다 |

첨부 형식 검사에 `file-type`은 쓰지 않는다. HWP를 `cfb`, HWPX를 `zip`으로만 알려 줘 직접 검사가 필요했다 **[실험]**(HWPX는 최소 구조의 시험 파일).

위 조합(당시 `postgres` 4.4.0, `file-type` 포함)을 설치했을 때 peer 충돌은 없었고 운영 의존성의 `npm audit`는 0건이었다 **[실험]**.

**출처**(2026-12-29 확인): [Next.js 설치](https://nextjs.org/docs/app/getting-started/installation) · [데이터 보안](https://nextjs.org/docs/app/guides/data-security) · [serverActions](https://nextjs.org/docs/app/api-reference/config/next-config-js/serverActions) · [proxyClientMaxBodySize](https://nextjs.org/docs/app/api-reference/config/next-config-js/proxyClientMaxBodySize) · [connection](https://nextjs.org/docs/app/api-reference/functions/connection) · [Drizzle PGlite](https://orm.drizzle.team/docs/connect-pglite) · [Supabase와 Drizzle](https://supabase.com/docs/guides/database/drizzle) · [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) · [Data API 보호](https://supabase.com/docs/guides/api/securing-your-api) · [서명된 업로드 주소](https://supabase.com/docs/reference/javascript/storage-from-createsigneduploadurl) · [PGlite socket](https://pglite.dev/docs/pglite-socket) · [Vercel 제한](https://vercel.com/docs/functions/limitations) · [OWASP 비밀번호](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) · [OWASP 파일](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html) · [Tiptap Next.js](https://tiptap.dev/docs/editor/getting-started/install/nextjs)

---

## 3. 테이블

아래 정의로 마이그레이션을 만들어 PGlite에 적용했고, 10개 테이블 모두 RLS가 켜지는 것과 잘못된 값이 거부되는 것을 확인했다 **[실험]**. `casing: 'snake_case'`를 `drizzle.config.ts`와 `drizzle()` 양쪽에 준다.

```ts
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
```

- `users`에는 비활성 열이 없다. 떠난 교인은 `pending`으로 되돌린다. 탈퇴는 행을 지우고 글의 `author_id`가 `null`이 된다.
- `attachments`는 글, 교회 정보, 삭제 예정 중 **정확히 하나**에 속한다. 글을 지울 때 첨부 행을 먼저 떼어 `purge_after = now()`로 바꾸므로, 저장소 삭제가 실패해도 나중에 다시 지울 수 있다.
- 여러 날 일정과 월 조회: `start_date <= 말일 AND end_date >= 1일`.
- 검색은 제목과 `body_text`의 `ILIKE`다. `%`, `_`, `\`는 앞에 `\`를 붙인다. 교회 규모에서는 별도 검색 색인을 두지 않는다.

### 초기 게시판

기획 3장의 19개를 `scripts/seed.ts`가 `ON CONFLICT (slug) DO NOTHING`으로 넣는다. 다시 실행해도 관리자가 고친 내용은 바뀌지 않는다. 소개글과 서식은 모두 빈 값이다.

| group | slug (sort_order 순) | intro_public | read | write | comments | 비고 |
|---|---|---|---|---|---|---|
| about | `nemo` | O | public | editor | X | |
| word | `sermon`, `poem`, `heart` | O | public | editor | X | |
| practice | `practice-body`, `practice-study`, `practice-ecology`, `practice-society`, `practice-parenting` | O | member | member | O | |
| together | `church-school`, `beautiful-life` | O | member | member | O | |
| nanum | `notice` | X | member | admin | O | |
| nanum | `meditation` | X | member | member | O | 말머리 `21주년` |
| nanum | `prayer`, `story` | X | member | member | O | |
| nanum | `album` | X | member | member | O | layout `album` |
| nanum | `yearly` | X | member | member | O | layout `yearly` |
| nanum | `housekeeping` | X | member | member | O | 말머리 `살림회의`, `살림 총회록` |
| nanum | `committee` | X | member | member | O | |

이름은 기획 3장과 같다. 예시 글은 `scripts/seed-demo.ts`가 따로 넣고, DB 주소가 `127.0.0.1`이 아니면 실행을 거부한다. 제목 앞에 "[예시]"를 붙인다.

---

## 4. 화면과의 약속

퍼블리싱 담당은 `lib/contracts.ts`, 아래 조회 함수, `actions/*.ts`, `lib/client/upload.ts`만 import한다. 다른 `lib` 파일은 바뀔 수 있다. 이름이나 타입을 바꿀 때는 개발 담당이 먼저 알린다.

### 4.1 퍼블 7장에서 바꾼 곳

| 바꾼 곳 | 이유 |
|---|---|
| `FormResult`에 `redirectTo`와 `reason: 'notfound'` 추가 | 서버 액션은 이동하지 않는다. 화면이 `router.push(result.redirectTo)`를 한다. 편집 내용을 지키는 결정 23과 규칙이 하나로 맞는다 |
| `PostRow.commentCount`를 선택 필드로 | 댓글이 없는 공개 게시판에서는 필드를 뺀다 |
| `PostRow.isExample` 삭제 | 예시 글은 제목에 "[예시]"가 있다. 운영에 없는 상태를 테이블에 두지 않는다 |
| `PostRow`에 `href`, `photoCount`, `hasVideo`를 항상 포함 | 주소를 화면에서 조립하지 않는다 |
| 일정은 ISO 문자열이 아니라 `YYYY-MM-DD`와 `HH:mm` | 하루 종일 일정에 시간대를 붙이면 날짜가 밀린다. 글과 댓글의 때는 요청대로 ISO다 |
| 조회 결과를 `Access<T>`로 감쌈 | 권한이 없으면 데이터 자체가 없어, 화면에서 실수로 보일 수 없다 |

권한이 없는 값은 `null`이 아니라 **필드가 없다**.

### 4.2 `lib/contracts.ts`

```ts
// 값과 타입만 둔다. 서버 전용 코드를 import하지 않으므로 클라이언트 컴포넌트에서도 쓸 수 있다.
export type Role = 'guest' | 'pending' | 'member' | 'editor' | 'admin'
export type BoardGroup = 'about' | 'word' | 'practice' | 'together' | 'nanum'
export type BoardLayout = 'list' | 'album' | 'yearly'
export type WriteAccess = 'member' | 'editor' | 'admin'
export type Visibility = 'public' | 'member'
export type IsoDateTime = string // '2026-12-29T01:53:29.203Z'
export type DateOnly = string // 'YYYY-MM-DD', 한국 날짜
export type TimeOnly = string // 'HH:mm', 한국 시각
export type Month = string // 'YYYY-MM'

export const LIMITS = {
  passwordMin: 10, passwordMax: 128, nameMax: 40, titleMax: 200, bodyTextMax: 50_000, commentMax: 2000,
  fileMaxBytes: 20 * 1024 * 1024, filesPerPost: 50, altMax: 200, heroLineMax: 10, resetHours: 24,
} as const
export const ACCEPT_IMAGE = '.jpg,.jpeg,.png,.webp'
export const ACCEPT_ALL = ACCEPT_IMAGE + ',.pdf,.hwp,.hwpx,.doc,.docx,.xls,.xlsx,.ppt,.pptx'

export type Viewer = { role: Role; name?: string }
export type MenuItem = { label: string; href: string }
export type MenuGroup = { key: BoardGroup; label: string; href: string; membersOnly?: boolean; items: MenuItem[] }
export type Page<T> = { items: T[]; page: number; totalPages: number }

export type FormResult = {
  ok: boolean
  message?: string
  fieldErrors?: Record<string, string>
  values?: Record<string, string> // 비밀번호 칸은 절대 넣지 않음
  reason?: 'session' | 'forbidden' | 'locked' | 'notfound'
  retryAfterSec?: number
  redirectTo?: string // 성공했을 때 갈 사이트 안 주소
}
export type FormAction = (prev: FormResult | null, form: FormData) => Promise<FormResult>

/** 읽기 결과. login·pending은 resolveAccess()가 이동시키므로 화면은 나머지만 다룬다. */
export type Access<T> =
  | { access: 'ok'; data: T }
  | { access: 'login' } | { access: 'pending' } | { access: 'forbidden' } | { access: 'notfound' }
export type Resolved<T> = Exclude<Access<T>, { access: 'login' | 'pending' }>

export type ImageRef = { src: string; width: number; height: number; alt: string }
export type Photo = { id: string; thumb: ImageRef; full: ImageRef }
export type FileRef = { id: string; name: string; ext: string; size: number; href: string }
export type UploadedFile =
  | { kind: 'image'; id: string; name: string; size: number; alt: string; photo: Photo }
  | { kind: 'document'; id: string; name: string; size: number; href: string }

export type PostRow = {
  id: number; title: string; href: string; boardSlug: string; boardName: string
  createdAt: IsoDateTime; hasAttachment: boolean; hasVideo: boolean; photoCount: number
  isNew: boolean; isPinned: boolean
  prefix?: string; year?: number; excerpt?: string; thumb?: ImageRef
  authorName?: string // 교인 이상에게만
  commentCount?: number // 댓글을 쓰는 게시판에서만
}
export type BoardSummary = { slug: string; name: string; href: string; hasNew?: boolean }
export type BoardInfo = BoardSummary & {
  group: BoardGroup; layout: BoardLayout; introHtml: string; isPublic: boolean; prefixes: string[]
}
export type BoardPage =
  | { canRead: false; need: 'login' | 'approval'; board: BoardInfo; siblings: BoardSummary[] }
  | {
      canRead: true; canWrite: boolean; board: BoardInfo; siblings: BoardSummary[]
      pinned: PostRow[]; posts: Page<PostRow>; prefix?: string; query?: string
      years: number[]; year?: number
    }
export type Comment = {
  id: number; authorName: string; createdAt: IsoDateTime; editedAt?: IsoDateTime
  text: string; canEdit: boolean; canDelete: boolean
}
export type PostDetail = {
  id: number; board: BoardInfo; title: string; prefix?: string; year?: number
  authorName?: string; createdAt: IsoDateTime; editedAt?: IsoDateTime; viewCount: number
  bodyHtml: string; stanzas?: string[][] // 시 이야기에서만
  youtubeId?: string; photos: Photo[]; files: FileRef[]
  comments?: Comment[] // 댓글이 없는 게시판이면 필드가 없음
  prev?: { title: string; href: string }; next?: { title: string; href: string }
  canEdit: boolean; canDelete: boolean; canComment: boolean
}
export type PostFormData = {
  mode: 'create' | 'edit'; board: BoardInfo; canPin: boolean
  submissionKey: string // 숨은 칸으로 그대로 돌려보냄
  years: number[] // 연도별 게시판에서만 채워짐
  hasTemplate: boolean
  initial: {
    id?: number; title: string; bodyHtml: string; prefix?: string; year?: number
    youtubeUrl: string; isPinned: boolean; files: UploadedFile[]
  }
}

export type EventItem = {
  id: number; title: string; startDate: DateOnly; endDate: DateOnly; allDay: boolean
  startTime?: TimeOnly; endTime?: TimeOnly; place?: string; description?: string
  visibility: Visibility; href: string // /events?month=…&open=…#event-…
}
export type EventsPage = { month: Month; today: DateOnly; events: EventItem[]; openId?: number }

export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6 // 0이 일요일
export type Worship = { name: string; time: string; place: string; isPrimary: boolean; weekday?: Weekday } // 요일을 모르면 weekday가 없음
export type ChurchInfo = { name: '하늘평화교회'; address?: string; phone?: string; email?: string; mapUrl?: string; logo?: ImageRef }
export type HomeData = {
  hero: { line1?: string; line2?: string; intro?: string; verse?: string; verseRef?: string }
  nextSunday: DateOnly // 주일 당일이면 그날. 대표 예배의 날짜로 쓰지 않는다
  primaryWorshipDate?: DateOnly // 대표 예배의 가장 가까운 날짜(오늘 포함). 요일을 모르면 없음
  primaryWorship?: Worship; otherWorship: Worship[]
  sermon?: { title: string; href: string; createdAt: IsoDateTime; excerpt: string }
  poem?: { title: string; href: string; stanzas: string[][] }
  practices: PracticeItem[]; events: EventItem[]; welcomeHtml?: string; church: ChurchInfo
}
export type PracticeItem = { slug: string; name: string; href: string; introExcerpt?: string }
export type AboutData = { introHtml?: string; pastorName?: string; pastorGreetingHtml?: string; photos: Photo[] }
export type WorshipData = { worship: Worship[]; church: ChurchInfo; welcomeHtml?: string }
export type PrivacyData = { html?: string; updatedAt?: IsoDateTime }
export type NanumData = {
  notices: PostRow[]; latest: PostRow[]; popular: PostRow[]; month: Month
  events: EventItem[] // 진행 중이거나 다가오는 일정 5건까지
  boards: BoardSummary[]; writableBoards: { name: string; href: string }[]
}
export type MyInfo = { name: string; email: string; role: Exclude<Role, 'guest'> }

export type AdminHome = { pendingCount: number; missing: { label: string; href: string }[] }
export type AdminMember = { id: string; name: string; email: string; role: Exclude<Role, 'guest'>; createdAt: IsoDateTime; isSelf: boolean
  hasWritten: boolean // 글이나 댓글이 남아 있음. 대기자라면 거절할 수 없고 계정 삭제만 됨
}
export type AdminMembers = { pending: AdminMember[]; members: Page<AdminMember>; query?: string }
export type AdminBoardRow = { slug: string; name: string; group: BoardGroup; read: Visibility; write: WriteAccess; hasIntro: boolean }
export type AdminBoard = AdminBoardRow & { layout: BoardLayout; introHtml: string; templateHtml: string; templateYear?: number }
export type AdminSettings = {
  hero: { line1: string; line2: string; intro: string; verse: string; verseRef: string }
  worship: Worship[]
  contact: { address: string; phone: string; email: string; mapUrl: string }
  about: { introHtml: string; pastorName: string; pastorGreetingHtml: string }
  welcomeHtml: string; privacyHtml: string; consentText: string
  logo?: UploadedFile; photos: UploadedFile[]
}
export type ResetLinkResult = { ok: true; url: string; expiresAt: IsoDateTime } | (FormResult & { ok: false })
```

### 4.3 조회 함수

서버 컴포넌트에서만 부른다. 보는 사람은 함수 안에서 쿠키로 알아내므로 **넘기지 않는다**. 같은 요청에서 여러 번 불러도 한 번만 조회한다(`cache`). 주소에서 온 값은 문자열 그대로 넘기면 함수가 검사한다. 잘못된 쪽 번호는 1쪽, 잘못된 달은 이번 달이 된다.

```ts
// lib/session/queries.ts
export function getViewer(): Promise<Viewer>
export function getMyInfo(): Promise<Access<MyInfo>>
export function getLoginPage(next: string | undefined): Promise<{ redirectTo?: string; next: string; fromMemberPage: boolean }>
export function getSignupPage(): Promise<{ redirectTo?: string; consentText?: string; signupOpen: boolean }>
export function getResetPage(token: string): Promise<{ usable: boolean }>
// lib/session/access.ts
export function resolveAccess<T>(result: Access<T>, currentPath: string): Resolved<T>
// lib/site/queries.ts
export function getChrome(): Promise<{ viewer: Viewer; menu: MenuGroup[]; church: ChurchInfo }>
export function getHome(): Promise<HomeData>
export function getAbout(): Promise<AboutData>
export function getWorship(): Promise<WorshipData>
export function getPrivacy(): Promise<PrivacyData>
export function getPractices(): Promise<PracticeItem[]>
// lib/boards/queries.ts
export function getBoardPage(slug: string, q: { page?: string; prefix?: string; q?: string; year?: string }): Promise<Access<BoardPage>>
export function getPost(slug: string, id: string): Promise<Access<PostDetail>>
export function getNewPostForm(slug: string): Promise<Access<PostFormData>>
export function getEditPostForm(slug: string, id: string): Promise<Access<PostFormData>>
export function getNanum(): Promise<Access<NanumData>>
// lib/events/queries.ts
export function getEventsPage(q: { month?: string; open?: string }): Promise<EventsPage>
// lib/admin/queries.ts
export function getAdminHome(): Promise<Access<AdminHome>>
export function getAdminMembers(q: { page?: string; q?: string }): Promise<Access<AdminMembers>>
export function getAdminBoards(): Promise<Access<AdminBoardRow[]>>
export function getAdminBoard(slug: string): Promise<Access<AdminBoard>>
export function getAdminEvents(q: { month?: string }): Promise<Access<EventsPage>>
export function getAdminEvent(id: string): Promise<Access<EventItem>>
export function getAdminSettings(): Promise<Access<AdminSettings>>
```

쓰는 방법:

```tsx
const result = resolveAccess(await getPost(slug, id), `/board/${slug}/${id}`)
if (result.access === 'notfound') notFound()          // app/board/[slug]/not-found.tsx
if (result.access === 'forbidden') return <Forbidden /> // 일반 컴포넌트
const post = result.data
```

- `resolveAccess`는 `login`이면 `/login?next=…`, `pending`이면 `/pending`으로 보낸다. 그 뒤에는 `ok`, `forbidden`, `notfound`만 남는다.
- 권한 검사가 글 존재 확인보다 먼저다. 방문자는 교인 게시판의 글 번호가 있는지 알 수 없다.
- 안내 공개 게시판을 방문자가 열면 `getBoardPage`는 `ok`와 `canRead: false`를 준다. 이때 글과 글 수에 관한 필드는 없다.
- 교인 화면에는 `loading.tsx`를 두지 않는다. 응답이 먼저 시작되면 이동과 404가 정상 상태 코드로 나가지 않는다.
- 접근이 막힌 화면의 `generateMetadata`에는 일반 제목을 쓴다. 공개가 아닌 게시판은 `robots: { index: false }`로 한다(`board.isPublic`).
- 쪽 크기: 목록 20, 앨범 24, 회원 30.

### 4.4 서버 액션

모두 `FormAction` 타입이라 `useActionState(action, null)`에 바로 넣는다. **절대 이동하거나 예외를 던져 권한 문제를 알리지 않는다.** 항상 `FormResult`를 준다. `fieldErrors`의 열쇠는 아래 칸 이름과 같고, 문구는 기획 5.4를 쓴다.

| 파일 | 액션 | FormData 칸 | 성공 |
|---|---|---|---|
| `actions/auth.ts` | `signup` | `name email password passwordConfirm consent(on)` | 바로 로그인, `redirectTo: '/pending'` |
| | `login` | `email password next` | `redirectTo`: 안전한 `next`, 없으면 `/nanum`, 대기자는 `/pending` |
| | `logout` | 없음 | `redirectTo: '/'` |
| | `resetPassword` | `token password passwordConfirm` | 모든 기기 로그아웃, `redirectTo: '/login'` |
| | `updateName` | `name` | `message` |
| | `changePassword` | `currentPassword password passwordConfirm` | 다른 기기 로그아웃, `message` |
| `actions/posts.ts` | `savePost` | `mode slug id? submissionKey title bodyHtml prefix? year? youtubeUrl isPinned(on)? files` | `redirectTo`: 글 주소 |
| | `deletePost` | `id` | `redirectTo`: 목록 |
| | `saveComment` | `postId id? text` | 화면 새로 고침 |
| | `deleteComment` | `id` | 화면 새로 고침 |
| `actions/admin.ts` | `approveMember`, `rejectMember` | `userId` | `message` |
| | `changeRole` | `userId role(pending·member·editor·admin)` | `message` |
| | `deleteMember` | `userId` | 탈퇴 처리, `message` |
| | `saveBoard` | `slug name introHtml templateHtml? templateYear?` | `message` |
| | `saveEvent` | `id? title startDate startTime endDate endTime allDay(on)? place description visibility` | `redirectTo`: 그 달의 `/admin/events` |
| | `deleteEvent` | `id` | 위와 같음 |
| | `saveSettings` | 아래 | `message` |

`savePost`의 `files`는 화면에 보이는 순서대로 만든 JSON 문자열 `[{"id":"…","alt":"…"}]`이다. 목록에서 빠진 기존 첨부는 지워진다. 문서의 `alt`는 빈 문자열로 둔다.

`saveSettings`의 칸: `heroLine1 heroLine2 heroIntro verse verseRef`, `worship`(JSON `Worship[]`), `address phone email mapUrl`, `introHtml pastorName pastorGreetingHtml welcomeHtml privacyHtml consentText`, `logo`(첨부 번호 또는 빈 값), `photos`(`files`와 같은 JSON). 예배의 오류 열쇠는 `worship.0.name`처럼 번호를 붙인다.

`FormAction`이 아닌 함수:

```ts
// actions/admin.ts — 링크는 이 응답에만 있다
export function createResetLink(userId: string): Promise<ResetLinkResult>
// actions/posts.ts — 글을 연 뒤 화면에서 한 번 부른다. 결과를 기다리지 않는다
export function recordView(postId: number): Promise<void>
```

`recordView`는 `sessionStorage`에 본 글 번호를 적어 새로고침 때 다시 부르지 않게 한다. 서버는 읽기 권한이 있을 때만 센다.

| `reason` | 뜻 | 화면이 할 일 |
|---|---|---|
| 없음 + `fieldErrors` | 입력 오류 | 첫 오류 칸으로 초점 |
| `session` | 로그인이 풀림 | 내용을 두고 새 창 로그인 안내 |
| `forbidden` | 권한 없음(대기로 되돌려진 경우 포함) | 내용을 두고 안내 |
| `locked` | 횟수 초과 | `retryAfterSec`로 안내 |
| `notfound` | 대상이 지워짐 | 안내 |
| 없음, `ok: false`, `message`만 | 서버 오류 | 다시 시도 안내 |

네트워크가 끊기면 액션 호출 자체가 예외를 던진다. 글쓰기 화면은 이것도 잡아 내용을 지켜야 한다.

### 4.5 첨부 올리기

```ts
// lib/client/upload.ts ('use client', 개발 담당이 작성)
export type UploadError = { code: 'type' | 'video' | 'heic' | 'size' | 'network' | 'session' | 'forbidden' | 'server'; message: string }
export function uploadFile(file: File, options: {
  imageOnly?: boolean                          // 앨범 사진 칸, 교회 정보 사진
  onProgress?: (percent: number) => void
  signal?: AbortSignal
}): Promise<{ ok: true; file: UploadedFile } | { ok: false; error: UploadError }>
```

파일마다 한 번 부르고 동시에 3개까지만 보낸다. 받은 `UploadedFile`을 화면 상태에 두었다가 저장할 때 `files`로 보낸다. 빼기는 화면 상태에서 지우기만 하면 된다. 문구는 기획 5.4대로 `message`에 담겨 온다.

사진 주소는 `/api/files/{id}?v=thumb`와 `?v=full`이다. 쿠키로 권한을 확인하므로 `<img>`나 `next/image`의 `unoptimized`로 쓴다.

### 4.6 본문과 시

- 편집기는 **Tiptap 3**이다. 도구 다섯 개와 허용 태그가 정확히 맞고, HTML로 내보내며, React 19를 지원한다. Lexical은 0.x이고 HTML 변환을 직접 붙여야 해서 고르지 않았다.
- 설정: `StarterKit.configure({ heading: { levels: [2] }, code: false, codeBlock: false, strike: false, italic: false, underline: false, horizontalRule: false, link: { openOnClick: false } })`, `immediatelyRender: false`. 비슷한 설정으로 운영 빌드 통과 **[실험]**. 브라우저에서 한글 조합 입력은 **[미확인]** 이다.
- 편집기에서 만든 빈 줄은 `<p></p>`로 저장된다. `.prose p:empty`에 한 줄 높이를 줘야 읽을 때도 보인다.
- **시의 연과 줄** (`toStanzas`): ① 빈 문단이 있으면 빈 문단이 연을, 나머지 문단과 `<br>`이 줄을 나눈다. ② 빈 문단은 없고 `<br>`이 있으면 문단이 연, `<br>`이 줄이다. ③ 둘 다 없으면 문단마다 한 줄이고 전체가 한 연이다. Enter로 쓰든 Shift+Enter로 쓰든 뜻대로 나온다.

---

## 5. 권한

### 5.1 판단 함수

`lib/permissions.ts`는 DB도 쿠키도 모르는 순수 함수다. 화면용 `canEdit` 같은 값과 저장할 때의 검사가 같은 함수를 쓴다.

```ts
type Actor = { id: string; role: 'pending' | 'member' | 'editor' | 'admin' } | null
type BoardRule = { readAccess: 'public' | 'member'; writeAccess: 'member' | 'editor' | 'admin'; introPublic: boolean; commentsEnabled: boolean }

isMember(a)                       // member, editor, admin
canReadIntro(a, board)            // introPublic 또는 isMember
canReadBoard(a, board)            // public 또는 isMember
canWritePost(a, board)            // writeAccess 이상
canEditPost(a, board, post)       // 자기 글이면서 지금도 canWritePost
canDeletePost(a, board, post)     // admin, 또는 canEditPost
canPin(a)                         // admin
canComment(a, board)              // commentsEnabled 이고 isMember
canEditComment(a, board, comment) // 자기 댓글이면서 canComment
canDeleteComment(a, board, comment)
canSeeAuthor(a)                   // isMember
canReadEvent(a, event)            // public 또는 isMember
canReadFile(a, file, board)       // ready 이고: 글 → canReadBoard, 교회 정보 → 모두, 붙지 않음 → 올린 사람만
canAdmin(a)
canChangeRole(a, targetId)        // admin 이고 자기 자신이 아님
```

### 5.2 검사하는 곳

화면은 `queries.ts`나 `actions`를 부르고, 이들이 보는 사람을 알아내 `service.ts`에 넘긴다. **검사는 service에서 한다.** 시험도 service를 직접 부른다.

| 경로 | 검사 |
|---|---|
| 게시판·글 조회 | slug로 게시판을 읽고 `canReadBoard` → 통과한 뒤에만 `board_id`를 조건에 넣어 글 조회. 다른 게시판 slug로 글 번호를 여는 것도 막힌다 |
| 검색 | 게시판 안에서만. 같은 함수, 같은 조건을 거친다 |
| 최신글·많이 본 글·첫 화면 | 게시판 전체를 읽어 `canReadBoard`로 거른 번호를 `board_id IN (…)`에 넣는다. SQL에 권한 규칙을 다시 쓰지 않는다 |
| 메뉴 | 같은 방식으로 거른 뒤 보낸다 |
| 일정 | 교인이 아니면 `visibility = 'public'` 조건 |
| 저장·지우기 | 트랜잭션 안에서 대상과 게시판을 다시 읽고 검사한 뒤 바꾼다. 폼의 slug나 작성자는 믿지 않는다 |
| 첨부 연결 | 내가 올렸고, `ready`이고, 아직 붙지 않았거나 이 글에 붙은 파일만 |
| 첨부 전송 | 요청마다 `canReadFile`. 실패하면 이유와 관계없이 404. 파일 이름도 보내지 않는다 |
| 관리자 | 조회와 액션마다 `canAdmin`. 레이아웃 검사에 기대지 않는다 |
| 역할 | 세션에 저장하지 않고 요청마다 DB에서 읽는다. 되돌리면 다음 요청부터 막힌다 |

---

## 6. 보안

### 6.1 세션

- 32바이트 난수 토큰을 쿠키에, SHA-256 해시를 DB에 둔다.
- 쿠키: `HttpOnly`, `SameSite=Lax`, `Path=/`. 운영은 `Secure`와 이름 `__Host-hp_session`, 개발은 `hp_session`.
- 마지막 사용 후 30일, 만든 뒤 90일이면 끝난다. 사용 시각은 하루 한 번만 고친다.
- 비밀번호 변경은 다른 세션을, 재설정과 계정 삭제는 모든 세션을 지운다.

### 6.2 비밀번호

- Node 내장 `scrypt`, **N=2^16, r=8, p=2**, 소금 16바이트, 결과 32바이트. OWASP가 동등하게 제시한 설정 가운데 메모리가 64MB인 쪽이다. 이 PC에서 431ms **[실험]**.
- Node 기본 메모리 한도로는 실패하므로 `maxmem`을 256MB로 준다 **[실험]**. 동기 함수는 서버 전체를 멈추므로 쓰지 않는다.
- `scrypt$16$8$2$소금$해시`로 저장해 나중에 설정을 올릴 수 있게 한다. 비교는 `timingSafeEqual`.
- 없는 이메일도 가짜 해시로 같은 계산을 해 응답 시간 차이를 줄인다.

### 6.3 시도 제한

- 시도를 **먼저 기록한 뒤** 세고, 한도를 넘으면 해시를 계산하지 않는다. 동시에 많이 보내도 빠져나가지 못한다. 성공하면 해당 이메일+IP 기록을 지운다.
- 하루 지난 기록은 로그인 때 함께 지운다.
- IP는 호스팅이 넣어 주는 헤더에서 읽는다. 어떤 헤더를 믿을지는 호스팅이 정해지면 확인한다 **[미확인]**.

### 6.4 CSRF와 본문

- 서버 액션은 Next.js가 `Origin`과 `Host`를 비교한다. 다른 출처는 거부되고 저장되지 않았다 **[실험]**. **`Origin`이 없는 요청은 통과했다** **[실험]**. 그래서 `SameSite=Lax`가 꼭 필요하고, 상태를 바꾸는 GET은 두지 않는다.
- 직접 만든 업로드 라우트는 자동 검사가 없으므로 `Origin`을 직접 비교한다.
- HTML은 저장할 때 `sanitize-html`로 정제한다. 허용 태그는 1.1과 같고 링크는 `http https mailto tel`만, `rel="noopener noreferrer nofollow"`를 붙인다. `script`, `onerror`, `javascript:`, `style`, `//주소`가 지워지는 것을 확인했다 **[실험]**.
- 관리자가 쓰는 소개글과 서식도 똑같이 정제한다. 유튜브는 주소에서 11자 번호만 뽑아 저장한다.
- 응답 헤더: `nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`(재설정 화면은 `no-referrer`), CSP `frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'; frame-src https://www.youtube-nocookie.com`. `script-src`는 1차에 넣지 않는다.

### 6.5 첨부

```
① prepareUpload(이름, 크기)  권한·확장자·크기 확인, 행 생성(ready=false, purge_after=48시간 뒤)
② 브라우저가 받은 주소로 PUT  운영: Supabase 서명 주소 / 개발: /api/uploads/{id}
③ finishUpload(id)           서버가 내려받아 실제 크기와 앞부분을 검사
                             사진은 WebP 두 장으로 다시 만들고, 문서는 그대로 최종 위치에 저장
                             임시 파일을 지우고 ready=true
```

- 화면은 `uploadFile` 하나만 부르고 이 과정을 몰라도 된다.
- 검사한 바이트를 서버가 최종 위치에 다시 쓰므로, 검사 뒤에 서명 주소로 바꿔치기할 수 없다.
- 확장자와 앞부분이 모두 맞아야 한다. JPG·PNG·WebP는 `sharp`로 실제로 읽고(6천만 화소까지), PDF는 `%PDF-`, HWP·DOC·XLS·PPT는 CFB 서명, HWPX·DOCX·XLSX·PPTX는 ZIP 서명과 내부 항목 이름을 본다. 매크로 문서(`docm` 등), SVG, GIF는 받지 않는다. 형식 검사는 악성 문서를 걸러 내지 못하므로 문서는 항상 내려받기로만 보낸다.
- 저장 이름은 첨부 번호로 만들고 원래 이름은 DB에만 둔다.
- 전송 헤더: 서버가 정한 `Content-Type`, `nosniff`, `Content-Security-Policy: default-src 'none'; sandbox`, `Cache-Control: private, no-cache`와 `ETag`(권한 확인 뒤 304), `X-Robots-Tag: noindex`. 사진만 `inline`, 문서는 `attachment; filename*=UTF-8''…`.
- 파일은 스트림으로 보낸다. Vercel은 스트림이 아닌 응답을 4.5MB로 제한한다.
- 정리는 `prepareUpload` 때마다 기한이 지난 것을 20개까지 지운다. 저장소에서 지운 뒤 행을 지운다. 아무도 올리지 않으면 정리도 미뤄지지만, 그동안 올린 사람 말고는 볼 수 없다. 글을 지울 때는 바로 지우기를 시도한다.
- 한 사람이 붙이지 않은 파일은 200개까지다.
- **`proxy.ts`를 두지 않는다.** 두면 10MB가 넘는 본문이 잘린다. 15MB 업로드가 `proxy.ts`가 없을 때는 됐고 있을 때는 오류가 났다 **[실험]**.

### 6.6 재설정 링크와 첫 관리자

- 링크는 `/reset/{토큰}`이다. DB에는 해시만 두고, 저장할 때 `DELETE … WHERE expires_at > now() RETURNING` 한 문장으로 써 버려 동시에 두 번 쓸 수 없다. 화면을 여는 것만으로는 소모되지 않아 메신저 미리보기가 먼저 열어도 괜찮다.
- 토큰이 주소에 있으므로 호스팅 접속 기록에 남을 수 있다. 한 번만 쓰고 24시간이면 끝나는 것으로 위험을 줄인다.
- 첫 관리자: 본인이 사이트에서 가입한 뒤, 서버 관리자가 `npm run admin:promote -- 이메일`을 실행한다. 비밀번호를 명령이나 문서에 적을 일이 없다. 웹에서 부를 수 있는 경로는 만들지 않는다.
- 자기 역할은 바꿀 수 없고 자기 계정은 지울 수 없어 관리자가 0명이 되지 않는다. 두 관리자가 동시에 서로를 내리는 경우는 관리자 행을 잠근 뒤 인원을 세어 막는다.

### 6.7 Supabase

- 앱은 서버에서 `postgres` 역할로 접속한다. 이 역할은 RLS를 우회하므로, **RLS는 외부 API 접근만 막고 우리 코드의 실수는 막지 못한다.** 권한 시험이 실제 방어선이다.
- 모든 테이블에 RLS를 켜고 정책을 두지 않는다. 쓰지 않는 Data API는 대시보드에서 끈다. 버킷은 비공개, 파일 한도 20MB.
- 트랜잭션 풀러에는 `prepare: false`가 필요하다. 마이그레이션은 앱 시작 때가 아니라 배포 전에 명령으로 실행한다.
- 비밀 값은 환경 변수에만 둔다: `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `SITE_URL`. `NEXT_PUBLIC_`은 쓰지 않는다. `.env.example`에는 이름만 적는다.

---

## 7. PGlite

### 7.1 실험 결과

| 상황 | 결과 |
|---|---|
| Next.js 개발 서버 안에서 PGlite를 직접 열고 25개씩 동시에 100번 저장 | 모두 성공, 코드 수정 뒤 새로 고침(HMR)에도 정상 |
| 프로세스 하나만 쓰다가 저장 도중 강제 종료 | 별도 시험 12번(대기 중 6, 쓰는 중 6)과 개발 서버 4번 모두 다시 열림. 확인된 저장은 남아 있음 |
| **같은 폴더를 두 곳에서 열기** | **막지 않고 오류도 없다. 양쪽이 50건씩 저장했는데 50건만 남았다.** 3번 모두 같았다 |
| 두 프로세스가 연 상태에서 강제 종료 | 한 번은 **DB가 다시 열리지 않게 망가졌다**. 따로 재현한 5번에서는 열렸다 |
| 상위 폴더가 없음 | `ENOENT`로 실패. 폴더를 먼저 만들어야 한다. 실패한 연결을 전역에 담아 두면 재시작 전까지 계속 실패한다 |
| `pglite-socket` 서버 하나에 연결 5개로 트랜잭션 60개 동시 실행(`FOR UPDATE`, 20개는 롤백) | 저장 40, 롤백 20으로 정확함 |
| Next.js를 그 서버에 연결해 동시에 100번 저장, HMR | 모두 성공 |

### 7.2 결정: 개발 DB를 별도 프로세스 하나로 둔다

Next.js 안에서 PGlite를 직접 열면, 개발 서버를 켠 채 시드나 관리자 명령을 실행하는 순간 위의 자료 손실이 생긴다. 그래서 `scripts/dev-db.ts`만 폴더를 열고, 앱과 스크립트는 모두 `postgres` 드라이버로 접속한다.

- 개발과 운영이 같은 드라이버와 같은 코드를 쓴다. 개발 DB일 때만 연결 수를 1개로 줄인다.
- **구현하며 바꿈**: socket 서버는 여러 접속의 메시지를 섞는다. 두 버전 짝 모두에서 오류(`34000`, `08P01`)가 났고, 0.4.5 짝에서는 800건 중 145건의 결과가 요청과 맞지 않았다 **[실험]**. 그래서 `dev-db.ts`가 한 번에 한 접속만 통과시키고, 앞 접속이 끊기면 `rollback`한 뒤 다음을 받는다. 바꾼 뒤에는 두 프로세스가 800건씩 동시에 조회해도 오류와 어긋난 결과가 0건이었다 **[실험]**. 운영 DB와는 관계없다.
- `npm run dev`는 `dev-db.ts`를 켜고 마이그레이션한 뒤 `next dev`를 실행한다.
- `dev-db.ts`는 **폴더를 열기 전에** 전용 포트를 잡아 두 번째 실행을 막는다. 제공되는 `pglite-server` 명령은 폴더를 먼저 열고 포트를 나중에 잡으므로 그대로 쓰지 않는다.
- 자료는 `.data/pg`, 파일은 `.data/files`에 두고 git에서 제외한다. 망가지면 `npm run db:reset`으로 다시 만든다. 개발 DB에는 실제 교인 정보를 넣지 않는다.
- 문서는 이 서버를 일반 Postgres와 다르며 모든 사용이 보장되지는 않는다고 설명한다. 개발에만 쓴다.

### 7.3 운영과의 차이

- **버전**: PGlite 0.4.5와 socket 0.1.5(PostgreSQL 17.5)로 정했다. 7.1의 트랜잭션 시험과 마이그레이션이 통과했다 **[실험]**. Supabase의 기본도 17로 보이며(2026년 5월 공지 기준), 프로젝트를 만들 때 확인한다.
- **동시성**: PGlite는 실제 연결이 하나라 트랜잭션이 차례로 실행된다. 잠금 경쟁은 드러나지 않으므로 공개 전에 Supabase 시험 프로젝트에서 확인한다.
- **규칙**: 트랜잭션 안에서는 반드시 넘겨받은 `tx`를 쓴다. 바깥 `db`를 쓰면 연결이 하나일 때 서로 기다릴 수 있다.
- **오류**: Drizzle이 원래 오류를 `cause`에 담는다. 중복은 `error.cause.code === '23505'`로 판단한다 **[실험]**.

### 7.4 시험과 빌드

- 시험은 메모리 PGlite를 직접 연다. 새 DB와 마이그레이션에 한 번 2~3초가 걸려, 파일마다 하나를 만들고 시험 사이에는 비운다.
- Vitest에서 `server-only`를 import하면 오류가 나므로 빈 모듈로 바꿔 준다 **[실험]**.
- 모든 조회 함수는 쿠키를 읽거나 `connection()`을 불러 요청 때 실행한다. 그러지 않으면 빌드할 때 DB를 읽고 그 내용이 굳는다. `cacheComponents`는 켜지 않는다.

---

## 8. 구현 순서

1. 설정, `lib/contracts.ts`, 조회·액션의 빈 껍데기를 먼저 올린다. 이때부터 퍼블리싱 담당이 타입에 맞춘 예시 데이터로 작업한다. 함께 PGlite 짝(7.3)과 Next.js 안의 `postgres` 3.4.12를 확인한다
2. 테이블, 마이그레이션, `dev-db`, 게시판 시드
3. `lib/permissions.ts`와 전체 조합 시험
4. 가입, 로그인, 세션, 재설정, 관리자 지정
5. 정제, 게시판과 글 조회·저장, 댓글, 검색, `/nanum`
6. 첨부(로컬 저장소)
7. 일정, 교회 정보, 관리자
8. 첫 화면 조회, 사이트맵, robots, 보안 헤더, 흐름 시험
9. Supabase 저장소 어댑터. 계정이 생기면 실제로 확인한다

### 구현하며 달라진 점

- PGlite 짝과 개발 DB 접속 방식을 바꿨다(7.2, 7.3).
- 사진은 확장자와 달라도 실제 형식이 JPG·PNG·WebP면 받는다. 어차피 새로 만든다.
- 앨범은 사진이나 영상이 있으면 본문이 비어도 된다.
- 방문자 IP는 `CLIENT_IP_HEADER`에 적은 헤더에서만 읽는다. 비워 두면 IP별 제한이 없고, 가입은 사이트 전체에서 1시간에 100건으로 제한한다. 이때는 다른 사람이 어떤 이메일로 5번 틀리면 그 이메일의 로그인이 15분 막힌다.
- 글이나 댓글을 쓴 적 있는 대기자는 '거절'로 지우지 않는다. 계정 삭제를 쓴다.
- 첫 화면 문장은 저장한 적이 없으면 시안 문구를 쓴다.
- 운영에서 동의 문구나 처리방침이 비면 서버가 가입을 거부한다(결정 34). 그래서 첫 관리자는 가입 대신 `npm run admin:create`로 만든다.
- 나눔마당 일정은 오늘부터 가까운 5건이다(결정 35). `month`는 기존 화면을 위해 남겼다.
- 예배 요일은 `weekday`(0이 일요일)로 저장한다(결정 36). 전에 저장한 자료에는 없으며 추측하지 않는다.
- 화면 시험은 따로 만든 DB(포트 54429, `.data/e2e`)를 쓴다.

---

## 9. 시험과 위험

### 9.1 시험

| 파일 | 확인 (기획 6장) |
|---|---|
| `permissions.test.ts` | 5역할 × 19게시판의 소개·읽기·쓰기·댓글 (A1) |
| `access.test.ts` | 방문자·대기자의 글·첨부·일정·메뉴 응답에 제목, 이름, 게시판 이름이 없음 (A2, A4, A5) |
| `mutations.test.ts` | 권한 없는 저장·지우기 거부, 남의 글과 첨부 번호 끼워 넣기, 두 번 저장 (A3, B2) |
| `auth.test.ts` | 되돌린 회원 차단, 재설정 한 번, 시도 제한과 동시 시도, 안전하지 않은 `next` (A7, B3, B4) |
| `content.test.ts` | 정제, 서식 유지, 시의 연과 줄, 유튜브 주소 (B5, B8) |
| `files.test.ts` | 크기, 바꾼 확장자, HEIC, EXIF 삭제, 전송 헤더, 정리 (B7) |
| `events.test.ts` | 달을 걸친 일정, 한국 시간의 오늘과 주일 |
| `schema.test.ts` | 모든 테이블의 RLS, 시드 두 번 실행 |
| `e2e/flow.spec.ts` | 가입 → 승인 → 글쓰기 → 댓글, 비회원 직접 접근, 검색엔진 차단 (B1, A2, A6) |

### 9.2 가장 위험한 부분

1. **교인 정보 노출**: 새 조회를 만들며 검사를 빠뜨리는 것. RLS가 막아 주지 않는다. 검사 위치를 service 한 곳으로 모으고 A1~A5를 자동화한다.
2. **운영 첨부 경로**: Supabase 서명 주소로 올리기와 서버의 재검증은 계정이 없어 시험하지 못했다 **[미확인]**.
3. **개발 DB와 운영 DB의 차이**: 7.3.
4. **호스팅 미정**: 요청 크기, IP 헤더, 실행 메모리가 달라질 수 있다.
5. **오래된 짝**: Drizzle 1.0이 후보 단계라 언젠가 옮겨야 한다. 1차에는 옮기지 않는다.

---

## 10. 파일 소유

같은 파일을 두 담당이 고치지 않는다. 상대 파일을 바꿔야 하면 소유자에게 요청한다.

### 개발 담당

```
package.json, package-lock.json     두 담당의 패키지 모두. 추가는 요청
tsconfig.json, next.config.ts, eslint.config.mjs, .gitignore, .env.example
drizzle.config.ts, drizzle/**, vitest.config.ts, playwright.config.ts
lib/contracts.ts                    공통 타입과 한도
lib/permissions.ts                  권한 판단 (순수 함수)
lib/db/{client,schema}.ts           연결, 테이블
lib/auth/**                         비밀번호 해시, 세션, 시도 제한
lib/session/{queries,access}.ts     보는 사람, 로그인 화면 자료, resolveAccess
lib/site/**  lib/boards/**  lib/events/**  lib/admin/**
                                    queries.ts(화면용), service.ts(검사와 DB)
lib/content/**                      정제, 글자 추출, 시, 유튜브
lib/storage/**                      로컬·Supabase 저장소, 사진 변환, 정리
lib/time.ts                         한국 시간 계산
lib/client/upload.ts                화면에서 부르는 올리기 함수
actions/{auth,posts,admin,uploads}.ts
app/api/files/[id]/route.ts, app/api/uploads/[id]/route.ts
app/robots.ts, app/sitemap.ts
scripts/{dev,dev-db,migrate,seed,seed-demo,promote-admin,db-reset}.ts
tests/**, e2e/flow.spec.ts
```

### 퍼블리싱 담당

```
app/** 의 page, layout, not-found, error, loading, icon과 CSS (위 api, robots, sitemap 제외)
components/**                       편집기와 첨부 화면 포함
components/__fixtures__/**          타입에 맞춘 예시 데이터
styles/**, public/**
scripts/bake-clouds.*               구름 이미지 만들기
e2e/visual/**                       화면 확인
```

- `next dev`는 기본으로 `AGENTS.md`를 만든다 **[실험]**. 원치 않는 파일이 생기지 않게 `next.config.ts`에 `agentRules: false`를 넣는다.
- 퍼블리싱 담당은 CSS Modules를 쓰므로 Tailwind는 설치하지 않는다.
- 개발 서버는 한 번에 하나만 켠다. 두 담당이 동시에 띄우면 `dev-db`가 두 번째를 막는다. 퍼블리싱 담당은 DB가 필요 없는 예시 데이터 단계에서는 `npx next dev -p 3001`을 쓴다. 단, 같은 폴더에서 `next dev` 두 개를 함께 켤 수 있는지는 확인하지 않았다 **[미확인]**. 안 되면 별도 작업 트리를 쓴다.

---

## 11. 남은 질문

**총괄·교회**
1. 원본 사진을 보관하지 않아도 되나요? 앨범을 사진 보관함으로 써 왔다면 카페 원본을 따로 보관해야 합니다.
2. 운영 호스팅은 어디로 하나요? Vercel이라면 4.5MB 제한은 위 방식으로 피합니다.

**기획**
1. 회원 관리 화면에 탈퇴 처리(`deleteMember`)와 확인 문구를 더해 주세요. 결정 3장에 있지만 기획 2.4의 동작 목록에는 없습니다.
2. HEIC 문구(1.1)를 확정해 주세요.

**디자인**
1. 설교 요약은 본문 앞 120자로 시작해도 되나요?

**퍼블리싱**
1. 서버 액션이 이동하지 않고 `redirectTo`를 주는 방식이면 충분한가요? 이 방식은 JavaScript가 꺼진 브라우저의 로그인을 지원하지 않습니다.
2. 시 규칙(4.6)이 세로쓰기 시에 맞나요?
