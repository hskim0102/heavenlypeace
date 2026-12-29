import { describe, expect, test } from 'vitest'
import { sanitize } from '@/lib/content/sanitize'
import { emptyToBlank, excerpt, toStanzas, toText } from '@/lib/content/text'
import { youtubeId } from '@/lib/content/youtube'

describe('정제', () => {
  test.each([
    ['<p>가<script>alert(1)</script></p>', '<p>가</p>'],
    ['<img src=x onerror=alert(1)>', ''],
    ['<p onclick="x()" style="color:red" class="a">가</p>', '<p>가</p>'],
    ['<iframe src="https://example.com"></iframe><p>가</p>', '<p>가</p>'],
    ['<svg><style><img src=x onerror=1></style></svg>', ''],
    ['<p>&lt;script&gt;</p>', '<p>&lt;script&gt;</p>'],
  ])('%s', (input, output) => expect(sanitize(input)).toBe(output))

  test.each(['javascript:alert(1)', 'JaVaScRiPt:alert(1)', ' java\nscript:alert(1)', 'data:text/html,x', 'vbscript:x', '//example.com'])('위험한 링크 %s', (href) => {
    expect(sanitize(`<a href="${href}">가</a>`)).not.toMatch(/href/)
  })
  test('편집기의 서식은 남는다', () => {
    const html = '<h2>제목</h2><p>가 <strong>나</strong><br />다</p><p></p><blockquote><p>라</p></blockquote><ul><li><p>마</p></li></ul><ol><li><p>바</p></li></ol>'
    expect(sanitize(html)).toBe(html)
    expect(sanitize('<a href="https://example.com" target="_blank">가</a>')).toBe('<a href="https://example.com" rel="noopener noreferrer nofollow">가</a>')
  })
  test('두 번 정제해도 같다', () => {
    const once = sanitize('<h1>가</h1><b>나</b><a href="mailto:a@example.com">다</a>')
    expect(sanitize(once)).toBe(once)
  })
})

test('글자만 뽑는다', () => {
  expect(toText('<h2>가</h2><p>나 &amp; 다<br />라</p><ul><li><p>마</p></li></ul>')).toBe('가\n나 & 다\n라\n마')
  expect(emptyToBlank('<p></p><p> \u00a0</p>')).toBe('')
  expect(excerpt('가'.repeat(120))).toBe('가'.repeat(120))
  expect(excerpt('가'.repeat(121))).toBe(`${'가'.repeat(120)}…`)
  expect(toText('<p>&amp;lt;</p>')).toBe('&lt;')
})

describe('시의 연과 줄', () => {
  test.each([
    ['Enter와 빈 줄', '<p>가</p><p>나</p><p></p><p>다</p>', [['가', '나'], ['다']]],
    ['빈 줄 여러 개와 앞뒤 빈 줄', '<p></p><p>가</p><p></p><p><br /></p><p>나</p><p></p>', [['가'], ['나']]],
    ['문단이 연, br이 줄', '<p>가<br />나</p><p>다</p>', [['가', '나'], ['다']]],
    ['br 두 번', '<p>가<br /><br />나</p>', [['가'], ['나']]],
    ['빈 줄과 br을 섞음', '<p>가<br />나</p><p>다</p><p></p><p>라</p>', [['가', '나', '다'], ['라']]],
    ['끝에 남은 br', '<p>가<br /></p><p>나</p>', [['가', '나']]],
    ['한 연', '<p>가</p><p>나</p>', [['가', '나']]],
    ['꾸밈과 기호', '<p><strong>가</strong> &amp; 나</p>', [['가 & 나']]],
    ['빈 글', '', []],
  ])('%s', (_name, html, stanzas) => expect(toStanzas(html)).toEqual(stanzas))
})

test.each([
  ['https://www.youtube.com/watch?v=abcdefghijk&t=10s', 'abcdefghijk'], ['youtu.be/abcdefghijk?si=x', 'abcdefghijk'],
  ['https://m.youtube.com/shorts/abcdefghijk', 'abcdefghijk'], ['https://youtube.com/live/abcdefghijk', 'abcdefghijk'],
  ['https://youtube.com.example.com/watch?v=abcdefghijk', null], ['https://example.com/?u=youtu.be/abcdefghijk', null],
  ['https://youtu.be/짧은', null], ['javascript:alert(1)', null], ['그냥 글', null], ['https://www.youtube.com/@channel', null],
])('유튜브 %s', (url, id) => expect(youtubeId(url)).toBe(id))
