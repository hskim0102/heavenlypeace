import { LIMITS } from '@/lib/contracts'
import type { Download } from './files'

/** 라우트 핸들러에는 Next.js의 출처 검사가 없어 직접 비교한다. Origin이 없으면 거부한다. */
export function isSameOrigin(headers: Headers): boolean {
  const origin = headers.get('origin')
  const host = headers.get('x-forwarded-host') ?? headers.get('host')
  if (!origin || !host || !URL.canParse(origin)) return false
  return new URL(origin).host === host
}

export async function readBody(request: Request, max: number = LIMITS.fileMaxBytes): Promise<Buffer | 'too-large'> {
  if (Number(request.headers.get('content-length') ?? 0) > max) return 'too-large'
  const parts: Uint8Array[] = []
  let size = 0
  const reader = request.body?.getReader()
  while (reader) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > max) {
      await reader.cancel()
      return 'too-large'
    }
    parts.push(value)
  }
  return Buffer.concat(parts)
}

export const etagOf = (file: Download) => `"${file.id}-${file.version}"`

export function downloadHeaders(file: Download, size: number): Record<string, string> {
  const fallback = file.inline ? 'photo.webp' : `file.${/\.([a-z0-9]+)$/i.exec(file.name)?.[1]?.toLowerCase() ?? 'bin'}`
  const encoded = encodeURIComponent((file.inline ? file.name.replace(/\.[^.]+$/, '.webp') : file.name).toWellFormed())
    .replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)
  return {
    'Content-Type': file.mime,
    ...(size > 0 && { 'Content-Length': String(size) }),
    'Content-Disposition': `${file.inline ? 'inline' : 'attachment'}; filename="${fallback}"; filename*=UTF-8''${encoded}`,
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'none'; sandbox",
    'Cache-Control': 'private, no-cache',
    'Cross-Origin-Resource-Policy': 'same-origin',
    'X-Robots-Tag': 'noindex',
    ETag: etagOf(file),
  }
}
