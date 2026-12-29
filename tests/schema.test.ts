import { eq, sql } from 'drizzle-orm'
import { expect, test } from 'vitest'
import { boards } from '@/lib/db/schema'
import { seedBoards } from '@/scripts/seed-boards'
import { setup } from './helpers'

const s = setup()

test('모든 테이블에 RLS가 켜져 있고 정책은 없다', async () => {
  const { rows } = await s.db.execute(sql`select relname, relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r'`) as unknown as { rows: { relname: string; relrowsecurity: boolean }[] }
  expect(rows).toHaveLength(10)
  expect(rows.filter((row) => !row.relrowsecurity)).toEqual([])
  expect(await s.db.execute(sql`select * from pg_policies`)).toMatchObject({ rows: [] })
})

test('시드를 다시 실행해도 관리자가 고친 내용이 남는다', async () => {
  await s.db.update(boards).set({ name: '고친 이름', introHtml: '<p>안내</p>' }).where(eq(boards.slug, 'story'))
  expect(await seedBoards(s.db)).toBe(0)
  const rows = await s.db.select().from(boards)
  expect(rows).toHaveLength(19)
  expect(rows.find((row) => row.slug === 'story')).toMatchObject({ name: '고친 이름', introHtml: '<p>안내</p>' })
  expect(rows.filter((row) => row.slug !== 'story').every((row) => row.introHtml === '' && row.templateHtml === '')).toBe(true)
})

test('공개 게시판에는 댓글을 켤 수 없다', async () => {
  await expect(s.db.update(boards).set({ commentsEnabled: true }).where(eq(boards.slug, 'sermon'))).rejects.toThrow()
})
