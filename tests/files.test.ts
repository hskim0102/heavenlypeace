import { eq } from 'drizzle-orm'
import sharp from 'sharp'
import { beforeEach, describe, expect, test } from 'vitest'
import * as board from '@/lib/boards/service'
import { LIMITS } from '@/lib/contracts'
import { attachments, posts } from '@/lib/db/schema'
import { canReceive, findDownload, finishUpload, parseFileChoices, prepareUpload, purge, purgeExpired } from '@/lib/storage/files'
import { downloadHeaders, isSameOrigin, readBody } from '@/lib/storage/http'
import { finalKeys } from '@/lib/storage/store'
import { form, MemoryStore, NOW, PDF, postForm, ROLES, setup, upload, uploadOk } from './helpers'

const s = setup()
let store: MemoryStore
beforeEach(() => { store = new MemoryStore() })
const rows = () => s.db.select().from(attachments)
const later = (hours: number) => new Date(NOW.getTime() + hours * 3_600_000)
const photo = (width = 3000, height = 1500) => sharp({ create: { width, height, channels: 3, background: '#88aacc' } }).jpeg()
  .withExif({ IFD0: { Make: 'SECRETCAM' }, IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '37/1 30/1 0/1' } }).toBuffer()
const code = (result: Awaited<ReturnType<typeof upload>>) => (result.ok ? 'ok' : result.error.code)

describe('올리기', () => {
  test('사진은 줄여서 새로 만들고 촬영 정보를 없앤다', async () => {
    const original = await photo()
    expect((await sharp(original).metadata()).exif).toBeDefined()
    const id = await uploadOk(s.as('member'), store, '사진.jpg', original)
    expect([...store.files.keys()].sort()).toEqual([finalKeys(id).full, finalKeys(id).thumb].sort()) // 원본은 남지 않는다
    for (const [key, edge] of [[finalKeys(id).full, 2048], [finalKeys(id).thumb, 640]] as const) {
      const meta = await sharp(store.files.get(key)!).metadata()
      expect(meta).toMatchObject({ format: 'webp', width: edge, height: edge / 2 })
      expect(meta.exif).toBeUndefined()
      expect(store.files.get(key)!.includes('SECRETCAM')).toBe(false)
    }
    expect((await rows())[0]).toMatchObject({ ready: true, width: 2048, height: 1024 })
  })

  test('실제 내용이 확장자와 다르면 거부하고 흔적을 지운다', async () => {
    const heic = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from('ftypheic'), Buffer.alloc(16)])
    const cases: [string, Buffer, string][] = [
      ['a.pdf', Buffer.from('<html><script>'), 'type'], ['a.jpg', PDF, 'type'], ['a.jpg', heic, 'heic'], ['a.jpg', Buffer.from('<svg onload="x"/>'), 'type'],
      ['a.hwp', PDF, 'type'], ['a.docx', Buffer.from('504b0304', 'hex'), 'type'], ['a.jpg', (await photo(100, 100)).subarray(0, 300), 'type'],
    ]
    for (const [name, bytes, expected] of cases) expect([name, code(await upload(s.as('member'), store, name, bytes))]).toEqual([name, expected])
    expect(await rows()).toEqual([])
    expect(store.files.size).toBe(0)
  })

  test.each([['a.heic', 'heic'], ['a.mp4', 'video'], ['a.exe', 'type'], ['a.svg', 'type'], ['a.html', 'type'], ['a.pdf.exe', 'type'], ['a', 'type'], ['a.constructor', 'type']])('확장자 %s', async (name, expected) => {
    expect(code(await upload(s.as('member'), store, name, PDF))).toBe(expected)
  })

  test('크기는 알려 온 값과 실제 값을 모두 본다', async () => {
    expect(code(await upload(s.as('member'), store, 'a.pdf', PDF, LIMITS.fileMaxBytes + 1))).toBe('size')
    const big = Buffer.concat([PDF, Buffer.alloc(LIMITS.fileMaxBytes)])
    expect(code(await upload(s.as('member'), store, 'a.pdf', big, 100))).toBe('size')
    expect(await rows()).toEqual([])
  })

  test.each(ROLES)('%s의 올리기 권한', async (role) => {
    expect(code(await upload(s.as(role), store, 'a.pdf', PDF))).toBe(role === 'guest' ? 'session' : role === 'pending' ? 'forbidden' : 'ok')
  })

  test('남이 준비한 올리기에 끼어들 수 없고, 경로는 이름에서 빠진다', async () => {
    const prepared = await prepareUpload(s.as('member'), store, { name: '..\\..\\/etc/문서.pdf', size: 10, imageOnly: false })
    if (!prepared.ok) throw new Error()
    expect((await rows())[0]!.originalName).toBe('문서.pdf')
    expect([await canReceive(s.as('member'), prepared.id), await canReceive(s.as('other'), prepared.id), await canReceive(s.as('guest'), prepared.id)]).toEqual([true, false, false])
    expect((await finishUpload(s.as('other'), store, prepared.id)).ok).toBe(false)
    expect(await rows()).toHaveLength(1)
  })
})

describe('붙이기와 보기', () => {
  const save = (who: 'member' | 'other' | 'editor', slug: string, ids: string[], extra: Record<string, string> = {}) =>
    board.savePost(s.as(who), postForm(slug, { files: JSON.stringify(ids.map((id) => ({ id, alt: '설명' }))), ...extra }))
  const canSee = async (id: string) => Object.fromEntries(await Promise.all(ROLES.map(async (role) => [role, (await findDownload(s.as(role), id, null)) !== null])))

  test('첨부는 글을 볼 수 있는 사람만 받는다', async () => {
    const secret = await uploadOk(s.as('member'), store, '비밀.pdf', PDF)
    expect(await canSee(secret)).toEqual({ guest: false, pending: false, member: true, editor: false, admin: false }) // 붙이기 전에는 올린 사람만
    expect((await save('member', 'story', [secret])).result.ok).toBe(true)
    expect(await canSee(secret)).toEqual({ guest: false, pending: false, member: true, editor: true, admin: true })
    const open = await uploadOk(s.as('editor'), store, '설교.pdf', PDF)
    await save('editor', 'sermon', [open])
    expect(await canSee(open)).toEqual({ guest: true, pending: true, member: true, editor: true, admin: true })
    expect(await findDownload(s.as('admin'), "' or 1=1", null)).toBeNull()
  })

  test('남의 첨부 번호를 끼워 넣으면 글도 저장되지 않는다', async () => {
    const mine = await uploadOk(s.as('member'), store, 'a.pdf', PDF)
    expect((await save('other', 'story', [mine])).result.fieldErrors).toHaveProperty('files')
    await save('member', 'prayer', [mine])
    expect((await save('editor', 'sermon', [mine])).result.fieldErrors).toHaveProperty('files') // 교인 글의 첨부를 공개 글로 빼낼 수 없다
    expect((await save('member', 'story', [mine])).result.fieldErrors).toHaveProperty('files')
    expect(await s.db.select().from(posts)).toHaveLength(1)
    expect(await findDownload(s.as('guest'), mine, null)).toBeNull()
  })

  test('검사를 마치지 않은 파일은 붙일 수 없다', async () => {
    const prepared = await prepareUpload(s.as('member'), store, { name: 'a.pdf', size: 10, imageOnly: false })
    if (!prepared.ok) throw new Error()
    expect((await save('member', 'story', [prepared.id])).result.fieldErrors).toHaveProperty('files')
  })

  test('글에서 뺀 파일과 지운 글의 파일을 정리한다', async () => {
    const ids = [await uploadOk(s.as('member'), store, 'a.pdf', PDF), await uploadOk(s.as('member'), store, 'b.pdf', PDF)]
    const created = await save('member', 'story', ids)
    const id = created.result.redirectTo!.split('/').at(-1)!
    const edited = await save('member', 'story', [ids[1]!], { mode: 'edit', id })
    expect(edited.removedFiles).toEqual([ids[0]])
    expect(await findDownload(s.as('member'), ids[0]!, null)).toBeNull()
    store.failRemove = true
    await purge(s.db, store, edited.removedFiles!, NOW)
    expect(await rows()).toHaveLength(2) // 저장소가 고장 나면 행을 남겨 다시 시도한다
    store.failRemove = false
    await purgeExpired(s.db, store, NOW)
    expect((await rows()).map((row) => row.id)).toEqual([ids[1]])
    const deleted = await board.deletePost(s.as('member'), form({ id }))
    expect(deleted.removedFiles).toEqual([ids[1]])
    await purge(s.db, store, deleted.removedFiles!, NOW)
    expect(await rows()).toEqual([])
    expect(store.files.size).toBe(0)
  })

  test('48시간 동안 붙이지 않은 파일만 지운다', async () => {
    const attached = await uploadOk(s.as('member'), store, 'a.pdf', PDF)
    await save('member', 'story', [attached])
    const left = await uploadOk(s.as('member'), store, 'b.pdf', PDF)
    await purgeExpired(s.db, store, later(47))
    expect(await rows()).toHaveLength(2)
    await purgeExpired(s.db, store, later(48))
    expect((await rows()).map((row) => row.id)).toEqual([attached])
    expect(store.files.has(finalKeys(left).document)).toBe(false)
    expect(store.files.has(finalKeys(attached).document)).toBe(true)
  })

  test('탈퇴해도 글의 첨부는 남는다', async () => {
    const id = await uploadOk(s.as('member'), store, 'a.pdf', PDF)
    await save('member', 'story', [id])
    const { users } = await import('@/lib/db/schema')
    await s.db.delete(users).where(eq(users.id, s.people.member))
    expect(await findDownload(s.as('other'), id, null)).not.toBeNull()
  })
})

test('첨부 목록 해석', () => {
  const id = '00000000-0000-4000-8000-000000000000'
  expect(parseFileChoices(JSON.stringify([{ id, alt: ' 가\n나 ' }]))).toEqual([{ id, alt: '가 나' }])
  for (const bad of ['{}', 'null', 'x', '[null]', '[{"id":1}]', JSON.stringify([{ id }, { id }]), JSON.stringify(Array(LIMITS.filesPerPost + 1).fill({ id }))]) {
    expect(parseFileChoices(bad)).toBeNull()
  }
})

describe('전송', () => {
  test('문서는 내려받기로만, 캐시는 매번 확인', () => {
    const headers = downloadHeaders({ id: 'x', key: 'k', version: 'document', mime: 'application/pdf', name: '주보 "1월"\r\nX-Bad: 1.pdf', inline: false }, 10)
    expect(headers['Content-Disposition']).toMatch(/^attachment; filename="file\.pdf"; filename\*=UTF-8''[A-Za-z0-9%._~!$&+-]+$/)
    expect(headers).toMatchObject({ 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, no-cache', 'X-Robots-Tag': 'noindex', 'Content-Security-Policy': "default-src 'none'; sandbox" })
  })
  test('다른 출처의 올리기는 거부한다', () => {
    const check = (headers: Record<string, string>) => isSameOrigin(new Headers(headers))
    expect(check({ host: 'a.example', origin: 'https://a.example' })).toBe(true)
    expect([check({ host: 'a.example', origin: 'https://b.example' }), check({ host: 'a.example' }), check({ host: 'a.example', origin: 'null' })]).toEqual([false, false, false])
  })
  test('길이를 속여도 한도에서 끊는다', async () => {
    const stream = new ReadableStream({ pull: (c) => c.enqueue(new Uint8Array(10)) })
    expect(await readBody(new Request('http://a', { method: 'PUT', body: stream, duplex: 'half' } as RequestInit), 100)).toBe('too-large')
    expect(await readBody(new Request('http://a', { method: 'PUT', body: 'abc' }), 3)).toEqual(Buffer.from('abc'))
  })
})
