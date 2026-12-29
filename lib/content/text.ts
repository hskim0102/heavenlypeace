// 이 파일의 함수는 sanitize()를 거친 HTML만 받는다.
const ENTITIES: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&nbsp;': ' ' }
const plain = (html: string) =>
  html.replace(/<[^>]*>/g, '').replace(/&(?:amp|lt|gt|quot|#39|nbsp);/g, (e) => ENTITIES[e]!).replace(/\u00a0/g, ' ')

export const toText = (html: string): string =>
  plain(html.replace(/<br\s*\/?>/g, '\n').replace(/<\/(?:p|h2|li|blockquote)>/g, '\n'))
    .replace(/[ \t]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{2,}/g, '\n').trim()

/** 본문이 비었으면 빈 문자열로 바꾼다. */
export const emptyToBlank = (html: string): string => (toText(html) ? html : '')

export function excerpt(text: string, max = 120): string {
  const flat = text.replace(/\s+/g, ' ').trim()
  const chars = Array.from(flat)
  return chars.length <= max ? flat : `${chars.slice(0, max).join('').trimEnd()}…`
}

/**
 * 시의 연과 줄.
 * 빈 문단이 있으면 빈 문단이 연을 나눈다. 없고 <br>이 있으면 문단이 연이다. 둘 다 없으면 전체가 한 연이다.
 */
export function toStanzas(html: string): string[][] {
  const paragraphs = [...html.matchAll(/<(p|h2|li)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/g)]
    .map((match) => match[2]!.replace(/(?:<br\s*\/?>)+$/, '').split(/<br\s*\/?>/).map((part) => plain(part).trim()))
  const isBlank = (lines: string[]) => lines.every((part) => part === '')
  const trimmed = paragraphs.slice(
    Math.max(0, paragraphs.findIndex((lines) => !isBlank(lines))),
    paragraphs.findLastIndex((lines) => !isBlank(lines)) + 1,
  )
  const hasBlank = trimmed.some(isBlank)
  const hasBreak = trimmed.some((lines) => lines.length > 1)
  const stanzas: string[][] = [[]]
  for (const lines of trimmed) {
    if (isBlank(lines) || (!hasBlank && hasBreak)) stanzas.push([])
    for (const part of lines) {
      if (part) stanzas.at(-1)!.push(part)
      else stanzas.push([]) // <br><br>도 연을 나눈다
    }
  }
  return stanzas.filter((stanza) => stanza.length > 0)
}
