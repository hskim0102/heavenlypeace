import { execFileSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import sharp from 'sharp'
import { E2E_ENV } from './env'

const run = randomBytes(4).toString('hex')
const account = (who: string) => ({ name: `시험 ${who}`, email: `${who}-${run}@example.com`, password: randomBytes(12).toString('base64url') })
const adminUser = account('admin')
const memberUser = account('member')
const TITLE = `비밀제목${run}`
const BODY = `비밀본문${run}`

async function signup(page: Page, user: typeof adminUser) {
  await page.goto('/signup')
  await page.getByLabel('이름', { exact: true }).fill(user.name)
  await page.getByLabel('이메일').fill(user.email)
  await page.locator('input[name=password]').fill(user.password)
  await page.locator('input[name=passwordConfirm]').fill(user.password)
  await page.locator('input[name=consent]').check()
  await page.getByRole('button', { name: '가입 신청' }).click()
  await page.waitForURL('**/pending')
}

test('가입, 승인, 글쓰기, 댓글, 그리고 비회원 차단', async ({ browser, baseURL }) => {
  const admin = await (await browser.newContext()).newPage()
  const member = await (await browser.newContext()).newPage()
  const guest = await browser.newContext()
  const errors: string[] = []
  for (const page of [admin, member]) page.on('pageerror', (error) => errors.push(error.message))

  await test.step('첫 관리자를 명령으로 지정한다', async () => {
    await signup(admin, adminUser)
    execFileSync(process.execPath, ['--import', 'tsx', 'scripts/promote-admin.ts', adminUser.email], { env: { ...process.env, ...E2E_ENV } })
    await admin.goto('/admin/members')
    await expect(admin.getByRole('heading', { level: 1 })).toBeVisible()
  })

  await test.step('승인 전에는 교인 글을 볼 수 없다', async () => {
    await signup(member, memberUser)
    await member.goto('/nanum')
    await member.waitForURL('**/pending')
    await member.goto('/admin/members')
    expect(await member.content()).not.toContain(adminUser.email)
  })

  await test.step('관리자가 승인하면 바로 볼 수 있다', async () => {
    await admin.reload()
    await admin.getByRole('button', { name: new RegExp(`^승인\\s*: ${memberUser.name}$`) }).click()
    await expect(admin.getByRole('button', { name: new RegExp(`^승인\\s*: ${memberUser.name}$`) })).toHaveCount(0)
    await member.goto('/nanum')
    await expect(member).toHaveURL(/\/nanum$/)
  })

  let postUrl = ''
  let fileUrl = ''
  await test.step('글과 사진, 문서를 올린다', async () => {
    await member.goto('/board/story/write')
    await member.getByLabel('제목', { exact: true }).fill(TITLE)
    await member.locator('[contenteditable=true]').click()
    await member.keyboard.type(BODY)
    const photo = await sharp({ create: { width: 900, height: 600, channels: 3, background: '#88aacc' } }).jpeg().toBuffer()
    await member.locator('input[type=file]').setInputFiles([
      { name: '사진.jpg', mimeType: 'image/jpeg', buffer: photo },
      { name: '문서.pdf', mimeType: 'application/pdf', buffer: Buffer.concat([Buffer.from('%PDF-1.7\n'), Buffer.alloc(19 * 1024 * 1024)]) },
    ])
    await expect.poll(async () => JSON.parse(await member.locator('input[name=files]').inputValue()).length).toBe(2)
    await member.getByRole('button', { name: '올리기', exact: true }).click()
    await member.waitForURL(/\/board\/story\/\d+$/)
    postUrl = member.url()
    await expect(member.getByRole('heading', { level: 1 })).toContainText(TITLE)
    await expect(member.getByText(BODY)).toBeVisible()
    fileUrl = (await member.locator('a[href^="/api/files/"]', { hasText: '문서.pdf' }).getAttribute('href'))!
    const file = await member.request.get(fileUrl)
    expect(file.status()).toBe(200)
    expect(file.headers()['content-disposition']).toContain('attachment')
  })

  await test.step('관리자가 댓글을 쓰고 글쓴이가 본다', async () => {
    await admin.goto(postUrl)
    await admin.getByLabel('댓글 쓰기').fill('<b>비밀댓글</b>')
    await admin.getByRole('button', { name: '댓글 올리기' }).click()
    await expect(admin.getByText('<b>비밀댓글</b>')).toBeVisible()
    await member.reload()
    await expect(member.getByText('<b>비밀댓글</b>')).toBeVisible()
  })

  await test.step('비회원은 주소를 알아도 볼 수 없다', async () => {
    const page = await guest.newPage()
    for (const path of [postUrl, '/nanum', '/board/story', '/', '/board/practice-body', `/board/sermon/${postUrl.split('/').at(-1)}`, '/sitemap.xml', '/admin']) {
      const response = await guest.request.get(path)
      const html = await response.text()
      for (const secret of [TITLE, BODY, '비밀댓글', memberUser.name, memberUser.email, '우리들의 이야기']) expect([path, html.includes(secret)]).toEqual([path, false])
      // 화면 사이를 옮길 때 받는 자료도 같아야 한다.
      const rsc = await (await guest.request.get(path, { headers: { RSC: '1' } })).text()
      expect([path, rsc.includes(TITLE), rsc.includes(memberUser.name)]).toEqual([path, false, false])
    }
    await page.goto(postUrl)
    await page.waitForURL(/\/login\?next=/)
    const denied = await guest.request.get(fileUrl)
    expect(denied.status()).toBe(404)
    expect(await denied.text()).not.toContain('PDF')
    const missing = await guest.request.get('/api/files/00000000-0000-4000-8000-000000000000')
    expect([missing.status(), await missing.text()]).toEqual([404, '이 파일을 볼 수 없습니다.'])
    expect((await guest.request.put('/api/uploads/00000000-0000-4000-8000-000000000000', { data: 'x', headers: { origin: baseURL! } })).status()).toBe(404)
  })

  await test.step('검색엔진에 알리지 않는다', async () => {
    const robots = await (await guest.request.get('/robots.txt')).text()
    expect(robots).toContain('Disallow: /nanum')
    const sitemap = await (await guest.request.get('/sitemap.xml')).text()
    expect(sitemap).toContain('/board/sermon')
    expect(sitemap).not.toContain('/board/story')
    expect((await guest.request.get('/login')).headers()['x-robots-tag']).toContain('noindex')
  })

  await test.step('로그아웃하면 뒤로 가도 볼 수 없고, 다시 로그인하면 그 글로 돌아온다', async () => {
    await member.goto('/me')
    await member.getByRole('button', { name: '로그아웃' }).first().click()
    await expect.poll(async () => (await member.request.get(postUrl)).url()).toContain('/login')
    await member.goto(postUrl)
    await member.waitForURL(/\/login\?next=/)
    await member.getByLabel('이메일').fill(memberUser.email)
    await member.locator('input[name=password]').fill(memberUser.password)
    await member.getByRole('button', { name: '로그인', exact: true }).last().click()
    await member.waitForURL(postUrl)
  })

  await test.step('글을 지우면 첨부도 사라진다', async () => {
    await member.getByRole('button', { name: /지우기/ }).first().click()
    await member.getByRole('dialog').getByRole('button', { name: '지우기' }).click()
    await member.waitForURL(/\/board\/story$/)
    expect((await member.request.get(fileUrl)).status()).toBe(404)
  })

  expect(errors).toEqual([])
})
