import { eq } from 'drizzle-orm'
import { describe, expect, test } from 'vitest'
import * as admin from '@/lib/admin/service'
import * as board from '@/lib/boards/service'
import type { Role } from '@/lib/contracts'
import { boards, comments, events, posts, users } from '@/lib/db/schema'
import * as calendar from '@/lib/events/service'
import * as site from '@/lib/site/service'
import { publicPages } from '@/lib/site/sitemap'
import { BOARD_SEEDS } from '@/scripts/seed-boards'
import { addPost, setup } from './helpers'

const s = setup()
const OUTSIDERS: Role[] = ['guest', 'pending']
const MEMBER_BOARDS = BOARD_SEEDS.filter((item) => item.readAccess === 'member').map((item) => item.slug)
const HIDDEN_NAMES = BOARD_SEEDS.filter((item) => !item.introPublic).map((item) => item.name)

async function fill() {
  const ids: Record<string, number> = {}
  for (const item of BOARD_SEEDS) {
    const secret = item.readAccess === 'member'
    ids[item.slug] = await addPost(s.db, item.slug, s.people.member, secret ? {} : { title: '공개제목', html: '<p>공개본문</p>' })
    if (secret) await s.db.insert(comments).values({ postId: ids[item.slug]!, authorId: s.people.member, body: '비밀댓글' })
  }
  await s.db.insert(events).values([
    { title: '비밀일정', startDate: '2026-12-30', endDate: '2026-12-30', visibility: 'member' },
    { title: '공개일정', startDate: '2026-12-31', endDate: '2026-12-31', visibility: 'public' },
  ])
  return ids
}
const leaks = (value: unknown) => {
  const json = JSON.stringify(value)
  return ['비밀', '이름교인', ...HIDDEN_NAMES].filter((word) => json.includes(word))
}

describe.each(OUTSIDERS)('%s에게 새지 않는다', (role) => {
  const access = role === 'guest' ? 'login' : 'pending'

  test('모든 게시판의 목록, 검색, 글', async () => {
    const ids = await fill()
    for (const item of BOARD_SEEDS) {
      const secret = MEMBER_BOARDS.includes(item.slug)
      const post = await board.getPost(s.as(role), item.slug, String(ids[item.slug]))
      expect(post.access).toBe(secret ? access : 'ok')
      for (const q of [{}, { q: '밀본' }, { q: '%' }]) { // '밀본'은 비밀본문에만 걸리는 검색어
        const page = await board.getBoardPage(s.as(role), item.slug, q)
        expect(leaks(page)).toEqual([])
        if (secret) {
          if (item.introPublic) {
            expect(page).toMatchObject({ access: 'ok', data: { canRead: false, need: role === 'guest' ? 'login' : 'approval' } })
            expect(Object.keys((page as { data: object }).data).sort()).toEqual(['board', 'canRead', 'need', 'siblings'])
          } else expect(page).toEqual({ access })
        }
      }
      expect(leaks(post)).toEqual([])
      if (post.access === 'ok') expect(post.data).not.toHaveProperty('authorName')
    }
  })

  test('있는 글과 없는 글에 똑같이 답하고, 공개 게시판 주소로 교인 글을 열 수 없다', async () => {
    const ids = await fill()
    expect(await board.getPost(s.as(role), 'prayer', String(ids.prayer))).toEqual(await board.getPost(s.as(role), 'prayer', '99999'))
    expect(await board.getPost(s.as(role), 'sermon', String(ids.prayer))).toEqual({ access: 'notfound' })
  })

  test('메뉴, 첫 화면, 일정, 사이트맵', async () => {
    await fill()
    const chrome = await site.getChrome(s.as(role), undefined)
    expect(leaks(chrome)).toEqual([])
    expect(chrome.menu.at(-1)).toEqual({ key: 'nanum', label: '나눔마당', href: '/nanum', membersOnly: true, items: [] })
    const home = await site.getHome(s.as(role))
    expect(leaks(home)).toEqual([])
    expect(home.words.map((word) => [word.slug, Boolean(word.latest)])).toEqual([['sermon', true], ['poem', true], ['heart', true]])
    const page = await calendar.getEventsPage(s.as(role), { month: '2026-12', open: '1' })
    expect(leaks(page)).toEqual([])
    expect(page.events.map((event) => event.title)).toEqual(['공개일정'])
    expect(page).not.toHaveProperty('openId')
    const paths = (await publicPages(s.as(role))).map((entry) => entry.path)
    for (const slug of MEMBER_BOARDS) expect(paths.some((path) => path.startsWith(`/board/${slug}`))).toBe(false)
    expect(paths.some((path) => path.startsWith('/board/sermon/'))).toBe(true)
  })

  test('나눔마당, 글쓰기, 관리자 조회', async () => {
    const ids = await fill()
    const c = s.as(role)
    for (const result of [
      await board.getNanum(c), await board.getNewPostForm(c, 'story'), await board.getEditPostForm(c, 'story', String(ids.story)),
      await admin.getAdminHome(c), await admin.getAdminMembers(c, {}), await admin.getAdminBoards(c), await admin.getAdminBoard(c, 'story'),
      await admin.getAdminSettings(c), await calendar.getAdminEvents(c, {}), await calendar.getAdminEvent(c, '1'),
    ]) expect(result).toEqual({ access })
  })
})

test.each(['member', 'editor'] as const)('%s는 관리자 조회를 할 수 없다', async (role) => {
  const c = s.as(role)
  for (const result of [
    await admin.getAdminHome(c), await admin.getAdminMembers(c, {}), await admin.getAdminBoards(c), await admin.getAdminBoard(c, 'story'),
    await admin.getAdminSettings(c), await calendar.getAdminEvents(c, {}), await calendar.getAdminEvent(c, '1'),
  ]) expect(result).toEqual({ access: 'forbidden' })
})

describe('교인', () => {
  test('글, 댓글, 이름, 앞뒤 글을 본다', async () => {
    const first = await addPost(s.db, 'story', s.people.other, { title: '먼저' })
    const post = await addPost(s.db, 'story', s.people.member, { title: '가운데' })
    const last = await addPost(s.db, 'story', s.people.other, { title: '나중' })
    await s.db.insert(comments).values([{ postId: post, authorId: s.people.other, body: '하나' }, { postId: post, authorId: s.people.member, body: '둘' }])
    expect(await board.getPost(s.as('member'), 'story', String(post))).toMatchObject({
      access: 'ok',
      data: {
        authorName: '이름교인', canEdit: true, canDelete: true, canComment: true,
        prev: { title: '먼저', href: `/board/story/${first}` }, next: { title: '나중', href: `/board/story/${last}` },
        comments: [{ text: '하나', canEdit: false, canDelete: false }, { text: '둘', canEdit: true, canDelete: true }],
      },
    })
    expect(await board.getPost(s.as('member'), 'story', '0')).toEqual({ access: 'notfound' })
    expect(await board.getPost(s.as('member'), 'story', '99999999999')).toEqual({ access: 'notfound' })
    expect(await board.getPost(s.as('member'), 'none', '1')).toEqual({ access: 'notfound' })
  })

  test('공개 글에는 댓글 필드가 없고 이름은 보인다', async () => {
    const id = await addPost(s.db, 'poem', s.people.editor, { html: '<p>가</p><p></p><p>나</p>' })
    const result = await board.getPost(s.as('member'), 'poem', String(id))
    expect(result).toMatchObject({ data: { authorName: '이름편집', stanzas: [['가'], ['나']], canComment: false } })
    expect((result as { data: object }).data).not.toHaveProperty('comments')
  })

  test('탈퇴한 사람의 글은 이름만 바뀐다', async () => {
    const id = await addPost(s.db, 'story', s.people.other)
    await s.db.delete(users).where(eq(users.id, s.people.other))
    expect(await board.getPost(s.as('member'), 'story', String(id))).toMatchObject({ data: { authorName: '탈퇴한 교인' } })
  })

  test('목록: 고정 글, 쪽, 검색, 말머리, 새 글', async () => {
    for (let n = 0; n < 45; n++) await addPost(s.db, 'meditation', s.people.member, { title: `글 ${n}`, createdAt: new Date(Date.UTC(2026, 11, 1, n)) })
    await addPost(s.db, 'meditation', s.people.member, { title: '100% 감사_글', prefix: '21주년', isPinned: true, html: '<p>본문에만 있는 낱말</p>' })
    const get = async (q: object) => {
      const result = await board.getBoardPage(s.as('member'), 'meditation', q)
      if (result.access !== 'ok' || !result.data.canRead) throw new Error()
      return result.data
    }
    const first = await get({})
    expect(first.pinned.map((row) => row.title)).toEqual(['100% 감사_글'])
    expect(first.pinned[0]).toMatchObject({ isNew: true, prefix: '21주년', authorName: '이름교인', commentCount: 0, hasAttachment: false })
    expect(first.posts).toMatchObject({ page: 1, totalPages: 3 })
    expect(first.posts.items[0]).toMatchObject({ title: '글 44', isNew: false })
    expect((await get({ page: '3' })).posts.items).toHaveLength(5)
    expect((await get({ page: '3' })).pinned).toEqual([])
    expect((await get({ page: '999' })).posts.page).toBe(3)
    expect((await get({ page: '-1' })).posts.page).toBe(1)
    for (const q of ['100%', '감사_', '낱말']) expect((await get({ q })).posts.items.map((row) => row.title)).toEqual(['100% 감사_글'])
    expect((await get({ q: '\\' })).posts.items).toEqual([])
    expect((await get({ prefix: '21주년' })).posts.items).toHaveLength(1)
    expect(await get({ prefix: '없는 말머리' })).not.toHaveProperty('prefix')
  })

  test('연도별: 가장 최근 연도를 열고 이름 순으로 모은다', async () => {
    await addPost(s.db, 'yearly', s.people.other, { year: 2025, title: '다른' })
    await addPost(s.db, 'yearly', s.people.member, { year: 2025, title: '교인' })
    await addPost(s.db, 'yearly', s.people.member, { year: 2023, title: '옛' })
    expect(await board.getBoardPage(s.as('member'), 'yearly', {})).toMatchObject({
      data: { year: 2025, years: [2025, 2023], posts: { items: [{ title: '교인' }, { title: '다른' }] } },
    })
    expect(await board.getBoardPage(s.as('member'), 'yearly', { year: '2024' })).toMatchObject({ data: { year: 2024, years: [2025, 2024, 2023], posts: { items: [] } } })
  })

  test('나눔마당', async () => {
    const ids = await fill()
    await addPost(s.db, 'story', s.people.member, { title: '오래된 인기 글', viewCount: 999, createdAt: new Date('2026-10-01T00:00:00Z') })
    await addPost(s.db, 'story', s.people.member, { title: '인기 글', viewCount: 5 })
    const result = await board.getNanum(s.as('member'))
    if (result.access !== 'ok') throw new Error()
    const { data } = result
    expect(data.notices.map((row) => row.id)).toEqual([ids.notice])
    expect(data.latest).toHaveLength(10)
    expect(data.latest.map((row) => row.id)).not.toContain(ids.notice)
    expect(data.popular).toHaveLength(5)
    expect(data.popular[0]!.title).toBe('인기 글')
    expect(data.events.map((event) => event.title)).toEqual(['비밀일정', '공개일정'])
    expect(data.writableBoards.map((item) => item.name)).not.toContain('공지')
    expect(data.writableBoards.map((item) => item.name)).not.toContain('생활설교')
    expect(data.boards.find((item) => item.slug === 'story')!.hasNew).toBe(true)
  })
})

test('조회수는 읽을 수 있는 사람만 올린다', async () => {
  const id = await addPost(s.db, 'story', s.people.member)
  await board.recordView(s.as('guest'), id)
  await board.recordView(s.as('pending'), id)
  await board.recordView(s.as('member'), id)
  await board.recordView(s.as('member'), Number.NaN)
  expect((await s.db.select().from(posts))[0]!.viewCount).toBe(1)
})

test('소개글은 공개 범위대로 나간다', async () => {
  await s.db.update(boards).set({ introHtml: '<p>안내</p>' })
  expect((await site.getPractices(s.as('guest'))).map((item) => item.introExcerpt)).toEqual(Array(5).fill('안내'))
  expect(await board.getBoardPage(s.as('guest'), 'practice-body', {})).toMatchObject({ data: { canRead: false, board: { introHtml: '<p>안내</p>' } } })
  expect(await board.getBoardPage(s.as('guest'), 'story', {})).toEqual({ access: 'login' })
})
