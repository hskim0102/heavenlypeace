import { safeError } from '@/lib/db/client'
import { getContext } from '@/lib/session/current'
import { findDownload } from '@/lib/storage/files'
import { downloadHeaders, etagOf } from '@/lib/storage/http'
import { getStore } from '@/lib/storage/store'

const missing = () =>
  new Response('이 파일을 볼 수 없습니다.', {
    status: 404,
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', 'X-Content-Type-Options': 'nosniff' },
  })

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const file = await findDownload(await getContext(), (await params).id, new URL(request.url).searchParams.get('v'))
    if (!file) return missing()
    // 권한을 확인한 뒤에만 304를 준다.
    if (request.headers.get('if-none-match')?.includes(etagOf(file))) {
      return new Response(null, { status: 304, headers: { ETag: etagOf(file), 'Cache-Control': 'private, no-cache' } })
    }
    const stored = await getStore().open(file.key)
    return stored ? new Response(stored.stream, { headers: downloadHeaders(file, stored.size) }) : missing()
  } catch (error) {
    console.error(safeError(error))
    return new Response('파일을 불러오지 못했습니다.', { status: 500, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } })
  }
}
