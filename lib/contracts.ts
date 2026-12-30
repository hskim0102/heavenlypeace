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
  today: DateOnly
  nextSunday: DateOnly // 주일 당일이면 그날. 대표 예배의 날짜로 쓰지 않는다
  primaryWorshipDate?: DateOnly // 대표 예배의 가장 가까운 날짜(오늘 포함). 요일을 모르면 없음
  primaryWorship?: Worship; otherWorship: Worship[]
  sermon?: { title: string; href: string; createdAt: IsoDateTime; excerpt: string }
  poem?: { title: string; href: string; stanzas: string[][] }
  words: WordCard[] // 말씀 묶음의 게시판과 새 글. 글이 없어도 게시판은 보인다
  photo?: Photo // 관리자가 올린 교회 사진의 첫 장
  practices: PracticeItem[]; events: EventItem[]; welcomeHtml?: string; church: ChurchInfo
}
export type WordCard = { slug: string; name: string; href: string; latest?: Pick<PostRow, 'title' | 'href' | 'createdAt' | 'excerpt' | 'thumb'> }
export type PracticeItem = { slug: string; name: string; href: string; introExcerpt?: string }
export type AboutData = { introHtml?: string; pastorName?: string; pastorGreetingHtml?: string; photos: Photo[] }
export type WorshipData = { worship: Worship[]; church: ChurchInfo; welcomeHtml?: string }
export type PrivacyData = { html?: string; updatedAt?: IsoDateTime }
export type NanumData = {
  notices: PostRow[]; latest: PostRow[]; popular: PostRow[]; month: Month
  events: EventItem[] // 진행 중이거나 다가오는 일정 5건까지
  boards: BoardSummary[]; writableBoards: { name: string; href: string }[]
}
export type SignupPage = {
  redirectTo?: string; consentText?: string
  signupOpen: boolean // false면 폼 대신 "가입 신청은 준비 중입니다."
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
