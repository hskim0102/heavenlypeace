export function siteUrl(): string {
  const url = process.env.SITE_URL
  if (url) return new URL(url).origin
  if (process.env.NODE_ENV === 'production') throw new Error('SITE_URL이 없습니다.')
  return `http://localhost:${process.env.PORT || 3000}`
}
