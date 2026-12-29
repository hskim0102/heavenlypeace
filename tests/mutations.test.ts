import { randomUUID } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { describe, expect, test } from 'vitest'
import * as admin from '@/lib/admin/service'
import * as board from '@/lib/boards/service'
import type { Role } from '@/lib/contracts'
import { boards, comments, events, posts, siteSettings, users } from '@/lib/db/schema'
import * as calendar from '@/lib/events/service'
import * as site from '@/lib/site/service'
import { ROLES, addPost, form, postForm, setup } from './helpers'

const s = setup()
const all = async () => ({ posts: await s.db.select().from(posts), comments: await s.db.select().from(comments) })
const reasonFor = (role: Role) => (role === 'guest' ? 'session' : 'forbidden')

describe('글 저장', () => {
  test.each([['story', 'member'], ['sermon', 'editor'], ['notice', 'admin']] as const)('%s는 %s부터 쓴다', async (slug, minimum) => {
    for (const role of ROLES) {
      const { result } = await board.savePost(s.as(role), postForm(slug))
      if (ROLES.indexOf(role) >= ROLES.indexOf(minimum)) expect(result).toMatchObject({ ok: true, redirectTo: expect.stringMatching(`^/board/${slug}/\\d+$`) })
      else expect(result).toMatchObject({ ok: false, reason: reasonFor(role) })
    }
    expect((await all()).posts).toHaveLength(ROLES.length - ROLES.indexOf(minimum))
  })

  test('정제해서 저장하고, 글쓴이는 폼이 아니라 로그인한 사람이다', async () => {
    const data = postForm('story', { bodyHtml: '<p>가</p><script>alert(1)</script><p onclick="x">나</p>', authorId: s.people.admin, isPinned: 'on', viewCount: '99' })
    await board.savePost(s.as('member'), data)
    expect((await all()).posts[0]).toMatchObject({ bodyHtml: '<p>가</p><p>나</p>', bodyText: '가\n나', authorId: s.people.member, isPinned: false, viewCount: 0 })
  })

  test('두 번 눌러도 하나만 생기고, 남의 열쇠로는 남의 글을 알 수 없다', async () => {
    const submissionKey = randomUUID()
    const both = await Promise.all([1, 2].map(() => board.savePost(s.as('member'), postForm('story', { submissionKey }))))
    expect(both[0]!.result).toEqual(both[1]!.result)
    expect(both[0]!.result.ok).toBe(true)
    expect((await all()).posts).toHaveLength(1)
    const stranger = await board.savePost(s.as('other'), postForm('story', { submissionKey }))
    expect(stranger.result.ok).toBe(false)
    expect(stranger.result).not.toHaveProperty('redirectTo')
  })

  test.each([
    ['title', { title: '  ' }], ['title', { title: '가'.repeat(201) }], ['bodyHtml', { bodyHtml: '<p> </p><img src=x>' }],
    ['prefix', { prefix: '없는 말머리' }], ['youtubeUrl', { youtubeUrl: 'https://example.com' }],
    ['files', { files: '{"a":1}' }], ['files', { files: '깨진 값' }], ['files', { files: JSON.stringify([{ id: randomUUID() }]) }],
  ])('입력 오류 %s', async (field, values) => {
    const { result } = await board.savePost(s.as('member'), postForm('story', values as Record<string, string>))
    expect(result.ok).toBe(false)
    expect(Object.keys(result.fieldErrors!)).toEqual([field])
    expect((await all()).posts).toEqual([])
  })

  test('앨범은 사진이나 영상이 있어야 하고 본문은 비어도 된다', async () => {
    expect((await board.savePost(s.as('member'), postForm('album', { bodyHtml: '' }))).result.ok).toBe(false)
    expect((await all()).posts).toEqual([])
    expect((await board.savePost(s.as('member'), postForm('album', { bodyHtml: '', youtubeUrl: 'https://youtu.be/abcdefghijk' }))).result.ok).toBe(true)
  })

  test('연도별 서식이 채워지고, 서식을 바꿔도 쓴 글은 그대로다', async () => {
    const save = (templateHtml: string, templateYear: string) =>
      admin.saveBoard(s.as('admin'), form({ slug: 'yearly', name: '돌아보기·바라보기', introHtml: '', templateHtml, templateYear }))
    expect((await save('<h2>감사</h2>', '2027')).ok).toBe(true)
    expect(await board.getNewPostForm(s.as('member'), 'yearly')).toMatchObject({ access: 'ok', data: { hasTemplate: true, initial: { year: 2027, bodyHtml: '<h2>감사</h2>' } } })
    await board.savePost(s.as('member'), postForm('yearly', { year: '2027', bodyHtml: '<h2>감사</h2><p>내용</p>' }))
    await save('<h2>새 서식</h2>', '2028')
    expect((await all()).posts[0]).toMatchObject({ year: 2027, bodyHtml: '<h2>감사</h2><p>내용</p>' })
    expect((await board.savePost(s.as('member'), postForm('yearly'))).result.fieldErrors).toHaveProperty('year')
  })
})

describe('고치기와 지우기', () => {
  test('글: 쓴 사람만 고치고, 관리자는 지우기만 한다', async () => {
    const id = String(await addPost(s.db, 'story', s.people.member, { title: '원래' }))
    for (const role of ['guest', 'pending', 'other', 'editor', 'admin'] as const) {
      const { result } = await board.savePost(s.as(role), postForm('story', { mode: 'edit', id, title: '바꿈' }))
      expect(result).toMatchObject({ ok: false, reason: role === 'guest' ? 'session' : 'forbidden' })
      if (role !== 'admin') expect((await board.deletePost(s.as(role), form({ id }))).result.ok).toBe(false)
    }
    expect((await all()).posts[0]!.title).toBe('원래')
    expect((await board.savePost(s.as('member'), postForm('story', { mode: 'edit', id, title: '바꿈' }))).result.ok).toBe(true)
    expect((await all()).posts[0]).toMatchObject({ title: '바꿈', editedAt: expect.any(Date) })
    expect((await board.getEditPostForm(s.as('admin'), 'story', id)).access).toBe('forbidden')
    expect((await board.deletePost(s.as('admin'), form({ id }))).result).toMatchObject({ ok: true, redirectTo: '/board/story' })
    expect((await all()).posts).toEqual([])
  })

  test('다른 게시판 이름을 붙여도 글이 옮겨지거나 바뀌지 않는다', async () => {
    const id = String(await addPost(s.db, 'story', s.people.member))
    const [before] = (await all()).posts
    expect((await board.savePost(s.as('member'), postForm('prayer', { mode: 'edit', id, title: '바꿈' }))).result.ok).toBe(false)
    expect((await all()).posts).toEqual([before])
  })

  test('편집자에서 내려온 사람은 자기 설교도 고치거나 지울 수 없다', async () => {
    const id = String(await addPost(s.db, 'sermon', s.people.member))
    expect((await board.savePost(s.as('member'), postForm('sermon', { mode: 'edit', id }))).result.reason).toBe('forbidden')
    expect((await board.deletePost(s.as('member'), form({ id }))).result.reason).toBe('forbidden')
  })

  test('댓글', async () => {
    const postId = String(await addPost(s.db, 'story', s.people.member))
    for (const role of ['guest', 'pending'] as const) {
      expect(await board.saveComment(s.as(role), form({ postId, text: '가' }))).toMatchObject({ ok: false, reason: reasonFor(role) })
    }
    expect((await board.saveComment(s.as('member'), form({ postId, text: ' ' }))).fieldErrors).toHaveProperty('text')
    expect((await board.saveComment(s.as('member'), form({ postId, text: ' <b>가</b>\r\n나 ' }))).ok).toBe(true)
    const [comment] = (await all()).comments
    expect(comment!.body).toBe('<b>가</b>\n나') // 글자 그대로 저장한다. 화면은 HTML로 넣지 않는다
    const id = String(comment!.id)
    for (const role of ['other', 'admin'] as const) expect((await board.saveComment(s.as(role), form({ postId, id, text: '바꿈' }))).reason).toBe('forbidden')
    for (const role of ['guest', 'pending', 'other'] as const) expect((await board.deleteComment(s.as(role), form({ id }))).ok).toBe(false)
    expect((await board.saveComment(s.as('member'), form({ postId, id, text: '바꿈' }))).ok).toBe(true)
    expect((await all()).comments[0]!.body).toBe('바꿈')
    expect((await board.deleteComment(s.as('admin'), form({ id }))).ok).toBe(true)
    expect((await all()).comments).toEqual([])
  })

  test('공개 게시판에는 관리자도 댓글을 쓸 수 없다', async () => {
    const postId = String(await addPost(s.db, 'sermon', s.people.editor))
    expect((await board.saveComment(s.as('admin'), form({ postId, text: '가' }))).reason).toBe('forbidden')
  })
})

describe('관리자 작업', () => {
  test.each(['guest', 'pending', 'member', 'editor'] as const)('%s는 아무것도 바꿀 수 없다', async (role) => {
    const c = s.as(role)
    const before = await s.db.select().from(users)
    const target = form({ userId: s.people.pending, role: 'admin' })
    for (const result of [
      await admin.approveMember(c, target), await admin.rejectMember(c, target), await admin.changeRole(c, target), await admin.deleteMember(c, target),
      await admin.createResetLink(c, s.people.admin, 'http://localhost'), await admin.saveBoard(c, form({ slug: 'story', name: '바꿈' })),
      (await admin.saveSettings(c, form({ address: '바꿈' }))).result, await calendar.saveEvent(c, form({ title: '가', startDate: '2027-01-01' })),
      await calendar.deleteEvent(c, form({ id: '1' })),
    ]) expect(result).toMatchObject({ ok: false, reason: reasonFor(role) })
    expect(await s.db.select().from(users)).toEqual(before)
    expect(await s.db.select().from(events)).toEqual([])
    expect(await s.db.select().from(siteSettings)).toEqual([])
    expect(await s.db.select().from(boards).where(eq(boards.name, '바꿈'))).toEqual([])
  })

  test('승인, 거절, 삭제', async () => {
    const roleOf = async (id: string) => (await s.db.select().from(users).where(eq(users.id, id)))[0]?.role
    const c = s.as('admin')
    expect((await admin.rejectMember(c, form({ userId: s.people.member }))).ok).toBe(false)
    expect((await admin.approveMember(c, form({ userId: s.people.pending }))).ok).toBe(true)
    expect(await roleOf(s.people.pending)).toBe('member')
    const postId = await addPost(s.db, 'story', s.people.other)
    await admin.changeRole(c, form({ userId: s.people.other, role: 'pending' }))
    expect((await admin.rejectMember(c, form({ userId: s.people.other }))).ok).toBe(false) // 글을 쓴 사람의 계정은 거절로 지우지 않는다
    expect((await admin.deleteMember(c, form({ userId: s.people.other }))).ok).toBe(true)
    expect(await roleOf(s.people.other)).toBeUndefined()
    expect((await s.db.select().from(posts).where(eq(posts.id, postId)))[0]!.authorId).toBeNull()
    expect((await admin.changeRole(c, form({ userId: s.people.member, role: 'owner' }))).ok).toBe(false)
    expect(await roleOf(s.people.member)).toBe('member')
  })

  test('관리자가 0명이 되지 않는다', async () => {
    const c = s.as('admin')
    for (const work of [admin.changeRole, admin.deleteMember]) expect((await work(c, form({ userId: s.people.admin, role: 'member' }))).ok).toBe(false)
    await admin.changeRole(c, form({ userId: s.people.other, role: 'admin' }))
    const other = { ...s.as('other'), actor: { id: s.people.other, role: 'admin' as const } }
    const results = await Promise.all([
      admin.changeRole(c, form({ userId: s.people.other, role: 'member' })), admin.changeRole(other, form({ userId: s.people.admin, role: 'member' })),
    ])
    expect(results.map((result) => result.ok).sort()).toEqual([false, true])
    expect(await s.db.select().from(users).where(eq(users.role, 'admin'))).toHaveLength(1)
  })

  test('게시판 설정은 권한을 바꾸지 않는다', async () => {
    const data = form({ slug: 'story', name: '새 이름', introHtml: '<p>안내<img src=x></p>', readAccess: 'public', introPublic: 'on', templateHtml: '<p>서식</p>' })
    expect((await admin.saveBoard(s.as('admin'), data)).ok).toBe(true)
    expect((await s.db.select().from(boards).where(eq(boards.slug, 'story')))[0])
      .toMatchObject({ name: '새 이름', introHtml: '<p>안내</p>', readAccess: 'member', introPublic: false, templateHtml: '' })
  })

  test('첫 화면 문장은 저장 전에는 기본값, 저장한 뒤에는 저장한 값이다', async () => {
    const hero = async () => (await site.getHome(s.as('guest'))).hero
    expect(await hero()).toMatchObject({ line1: '하늘의 평화를', line2: '땅에서 연습합니다', verseRef: '누가복음 2장 14절, 개역개정' })
    expect((await admin.saveSettings(s.as('admin'), form({ heroLine1: '새 문장', heroLine2: '', heroIntro: '하나\r\n둘 ', verse: '', verseRef: '' }))).result).toMatchObject({ ok: true })
    const saved = await hero()
    expect(saved).toMatchObject({ line1: '새 문장', intro: '하나\n둘' })
    expect(saved.line2 ?? '').toBe('')
    expect(JSON.stringify(saved)).not.toContain('누가복음')
  })
})
