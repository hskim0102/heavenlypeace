import { eq } from 'drizzle-orm'
import { expect, test } from 'vitest'
import * as admin from '@/lib/admin/service'
import { comments, posts, users } from '@/lib/db/schema'
import { addPost, addUser, form, setup } from './helpers'

const s = setup()

test('글이나 댓글을 쓴 대기자를 구분하고, 그 자리에서 계정을 지울 수 있다', async () => {
  const writer = await addUser(s.db, 'pending', '쓴사람')
  const commenter = await addUser(s.db, 'pending', '댓글사람')
  const postId = await addPost(s.db, 'story', writer)
  await s.db.insert(comments).values({ postId, authorId: commenter, body: '가' })
  const load = async () => {
    const result = await admin.getAdminMembers(s.as('admin'), {})
    if (result.access !== 'ok') throw new Error()
    return result.data
  }
  const data = await load()
  expect(Object.fromEntries(data.pending.map((row) => [row.id, row.hasWritten]))).toEqual({ [s.people.pending]: false, [writer]: true, [commenter]: true })
  expect(data.members.items.every((row) => row.hasWritten === false)).toBe(true)

  // 화면의 구분과 서버의 거절 규칙이 같다.
  for (const row of data.pending) expect((await admin.rejectMember(s.as('admin'), form({ userId: row.id }))).ok).toBe(!row.hasWritten)
  for (const userId of [writer, commenter]) expect((await admin.deleteMember(s.as('admin'), form({ userId }))).ok).toBe(true)
  expect((await load()).pending).toEqual([])
  expect((await s.db.select().from(posts).where(eq(posts.id, postId)))[0]!.authorId).toBeNull()
  expect(await s.db.select().from(users).where(eq(users.id, writer))).toEqual([])
})
