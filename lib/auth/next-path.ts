const BLOCKED = /^\/(login|signup|pending|reset|forgot-password|api)(\/|$|\?|#)/

/** 이 사이트 안의 주소만 돌려준다. 아니면 '/nanum'. */
export function safeNext(value: string | undefined | null): string {
  const fallback = '/nanum'
  if (!value || value.length > 500 || !value.startsWith('/') || /[\\\u0000-\u0020\u007f]/.test(value)) return fallback
  let url: URL
  try {
    url = new URL(value, 'http://internal.invalid')
  } catch {
    return fallback
  }
  if (url.origin !== 'http://internal.invalid' || url.pathname.startsWith('//')) return fallback
  const path = url.pathname + url.search + url.hash
  return BLOCKED.test(path) ? fallback : path
}
