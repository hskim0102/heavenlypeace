import sanitizeHtml from 'sanitize-html'

/** 편집기의 도구(굵게, 작은 제목, 인용, 목록, 링크)와 같은 목록이다. 한쪽만 바꾸지 않는다. */
export const ALLOWED_TAGS = ['p', 'br', 'strong', 'h2', 'blockquote', 'ul', 'ol', 'li', 'a']

export function sanitize(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: { a: ['href', 'rel'] },
    allowedSchemes: ['http', 'https', 'mailto', 'tel'],
    allowProtocolRelative: false,
    transformTags: {
      b: 'strong', h1: 'h2', h3: 'h2',
      a: (_tag, attribs): sanitizeHtml.Tag => ({
        tagName: 'a',
        attribs: { ...(attribs.href && { href: attribs.href }), rel: 'noopener noreferrer nofollow' },
      }),
    },
  }).trim()
}
