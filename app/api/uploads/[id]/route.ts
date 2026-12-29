import { safeError } from '@/lib/db/client'
import { getContext } from '@/lib/session/current'
import { canReceive } from '@/lib/storage/files'
import { isSameOrigin, readBody } from '@/lib/storage/http'
import { getStore, incomingKey, LocalStore } from '@/lib/storage/store'

/** 로컬 저장소를 쓸 때만 동작한다. Supabase를 쓰면 브라우저가 저장소로 직접 올린다. */
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const store = getStore()
    if (!(store instanceof LocalStore) || !isSameOrigin(request.headers)) return new Response(null, { status: 404 })
    if (!(await canReceive(await getContext(), id))) return new Response(null, { status: 404 })
    const bytes = await readBody(request)
    if (bytes === 'too-large') return new Response(null, { status: 413 })
    await store.put(incomingKey(id), bytes)
    return new Response(null, { status: 204 })
  } catch (error) {
    console.error(safeError(error))
    return new Response(null, { status: 500 })
  }
}
