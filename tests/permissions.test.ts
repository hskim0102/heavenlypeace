import { describe, expect, test } from 'vitest'
import type { Role } from '@/lib/contracts'
import {
  canAdmin, canChangeRole, canComment, canDeleteComment, canDeletePost, canEditComment, canEditPost, canPin, canReadBoard, canReadEvent, canReadFile,
  canReadIntro, canSeeAuthor, canUpload, canWritePost, type Actor,
} from '@/lib/permissions'
import { BOARD_SEEDS } from '@/scripts/seed-boards'
import { ROLES } from './helpers'

// 기획 3장의 표를 코드와 따로 적은 것이다. 시드나 권한 함수에서 가져오지 않는다.
// 칸: 소개글, 읽기, 쓰기, 댓글을 할 수 있는 가장 낮은 역할
type Need = Role | 'none'
const OPEN: Need[] = ['guest', 'guest', 'editor', 'none']
const GUIDED: Need[] = ['guest', 'member', 'member', 'member']
const CLOSED: Need[] = ['member', 'member', 'member', 'member']
const TABLE: Record<string, Need[]> = {
  nemo: OPEN, sermon: OPEN, poem: OPEN, heart: OPEN,
  'practice-body': GUIDED, 'practice-study': GUIDED, 'practice-ecology': GUIDED, 'practice-society': GUIDED, 'practice-parenting': GUIDED,
  'church-school': GUIDED, 'beautiful-life': GUIDED,
  notice: ['member', 'member', 'admin', 'member'],
  meditation: CLOSED, prayer: CLOSED, story: CLOSED, album: CLOSED, yearly: CLOSED, housekeeping: CLOSED, committee: CLOSED,
}
const actorOf = (role: Role): Actor => (role === 'guest' ? null : { id: role, role })
const allowed = (role: Role, need: Need) => need !== 'none' && ROLES.indexOf(role) >= ROLES.indexOf(need)

test('게시판 19개가 표와 같다', () => {
  expect(BOARD_SEEDS.map((board) => board.slug)).toEqual(Object.keys(TABLE))
})

describe.each(BOARD_SEEDS.map((board) => [board.slug, board] as const))('%s', (slug, board) => {
  test.each(ROLES)('%s', (role) => {
    const actor = actorOf(role)
    const [intro, read, write, comment] = TABLE[slug]!.map((need) => allowed(role, need))
    expect({ intro: canReadIntro(actor, board), read: canReadBoard(actor, board), write: canWritePost(actor, board), comment: canComment(actor, board) })
      .toEqual({ intro, read, write, comment })
    // 남의 글은 관리자만 지울 수 있고, 아무도 고칠 수 없다.
    expect(canEditPost(actor, board, { authorId: 'someone' })).toBe(false)
    expect(canDeletePost(actor, board, { authorId: 'someone' })).toBe(role === 'admin')
    expect(canEditComment(actor, board, { authorId: 'someone' })).toBe(false)
    expect(canDeleteComment(actor, board, { authorId: 'someone' })).toBe(role === 'admin')
    // 자기 글도 지금 쓰기 권한이 있어야 고친다. 탈퇴한 사람의 글(null)은 누구의 것도 아니다.
    expect(canEditPost(actor, board, { authorId: role })).toBe(write)
    expect(canEditPost(actor, board, { authorId: null })).toBe(false)
  })
})

test.each(ROLES)('게시판과 관계없는 권한: %s', (role) => {
  const actor = actorOf(role)
  const member = allowed(role, 'member')
  expect(canSeeAuthor(actor)).toBe(member)
  expect(canUpload(actor)).toBe(member)
  expect(canReadEvent(actor, { visibility: 'public' })).toBe(true)
  expect(canReadEvent(actor, { visibility: 'member' })).toBe(member)
  expect(canAdmin(actor)).toBe(role === 'admin')
  expect(canPin(actor)).toBe(role === 'admin')
  expect(canChangeRole(actor, 'someone')).toBe(role === 'admin')
  expect(canChangeRole(actor, role)).toBe(false)
})

describe('첨부', () => {
  const now = new Date()
  const later = new Date(now.getTime() + 1000)
  const file = { ready: true, uploaderId: 'member', settingSlot: null, postId: null, purgeAfter: later }
  const member = BOARD_SEEDS.find((board) => board.slug === 'story')!
  const open = BOARD_SEEDS.find((board) => board.slug === 'sermon')!
  test.each(ROLES)('%s', (role) => {
    const actor = actorOf(role)
    const isMember = allowed(role, 'member')
    expect(canReadFile(actor, { ...file, postId: 1, purgeAfter: null }, member, now)).toBe(isMember)
    expect(canReadFile(actor, { ...file, postId: 1, purgeAfter: null }, open, now)).toBe(true)
    expect(canReadFile(actor, { ...file, postId: 1, purgeAfter: null }, null, now)).toBe(false)
    expect(canReadFile(actor, { ...file, settingSlot: 'logo', purgeAfter: null }, null, now)).toBe(true)
    expect(canReadFile(actor, file, null, now)).toBe(role === 'member')
    expect(canReadFile(actor, { ...file, purgeAfter: now }, null, now)).toBe(false)
    expect(canReadFile(actor, { ...file, ready: false, settingSlot: 'logo' }, open, now)).toBe(false)
  })
})
