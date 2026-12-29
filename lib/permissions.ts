// DB도 쿠키도 모르는 순수 함수. 권한 규칙은 이 파일에만 둔다.
import type { Role, Visibility, WriteAccess } from '@/lib/contracts'

export type MemberRole = Exclude<Role, 'guest'>
export type Actor = { id: string; role: MemberRole } | null
export type BoardRule = {
  readAccess: Visibility
  writeAccess: WriteAccess
  introPublic: boolean
  commentsEnabled: boolean
}
type Owned = { authorId: string | null }

const RANK: Record<MemberRole, number> = { pending: 0, member: 1, editor: 2, admin: 3 }
const atLeast = (actor: Actor, role: MemberRole): boolean => actor !== null && RANK[actor.role] >= RANK[role]
const owns = (actor: Actor, item: Owned): boolean => actor !== null && item.authorId === actor.id

export const isMember = (actor: Actor) => atLeast(actor, 'member')
export const canAdmin = (actor: Actor) => atLeast(actor, 'admin')

export const canReadBoard = (actor: Actor, board: BoardRule) => board.readAccess === 'public' || isMember(actor)
export const canReadIntro = (actor: Actor, board: BoardRule) => board.introPublic || canReadBoard(actor, board)
export const canWritePost = (actor: Actor, board: BoardRule) => canReadBoard(actor, board) && atLeast(actor, board.writeAccess)
export const canEditPost = (actor: Actor, board: BoardRule, post: Owned) => owns(actor, post) && canWritePost(actor, board)
export const canDeletePost = (actor: Actor, board: BoardRule, post: Owned) => canAdmin(actor) || canEditPost(actor, board, post)
export const canPin = canAdmin

export const canComment = (actor: Actor, board: BoardRule) => board.commentsEnabled && isMember(actor) && canReadBoard(actor, board)
export const canEditComment = (actor: Actor, board: BoardRule, comment: Owned) => owns(actor, comment) && canComment(actor, board)
export const canDeleteComment = (actor: Actor, board: BoardRule, comment: Owned) =>
  canAdmin(actor) || canEditComment(actor, board, comment)

export const canSeeAuthor = isMember
export const canReadEvent = (actor: Actor, event: { visibility: Visibility }) => event.visibility === 'public' || isMember(actor)
export const canUpload = isMember

export type FileRule = { ready: boolean; uploaderId: string | null; settingSlot: string | null; postId: number | null; purgeAfter: Date | null }
/** 글에 붙은 파일이면 그 게시판을 함께 넘긴다. */
export function canReadFile(actor: Actor, file: FileRule, board: BoardRule | null, now: Date): boolean {
  if (!file.ready) return false
  if (file.settingSlot !== null) return true
  if (file.postId !== null) return board !== null && canReadBoard(actor, board)
  return isMember(actor) && file.uploaderId === actor!.id && file.purgeAfter !== null && file.purgeAfter > now
}

export const canChangeRole = (actor: Actor, targetId: string) => canAdmin(actor) && actor!.id !== targetId
