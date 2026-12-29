'use client'

import { finish, prepare } from '@/actions/uploads'
import type { UploadedFile } from '@/lib/contracts'

export type UploadError = {
  code: 'type' | 'video' | 'heic' | 'size' | 'network' | 'session' | 'forbidden' | 'server'
  message: string
}
export type UploadOptions = { imageOnly?: boolean; onProgress?: (percent: number) => void; signal?: AbortSignal }
export type UploadResult = { ok: true; file: UploadedFile } | { ok: false; error: UploadError }

function put(url: string, headers: Record<string, string>, file: File, { onProgress, signal }: UploadOptions): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest() // fetch는 올리는 진행 정도를 알려 주지 않는다
    const abort = () => request.abort()
    const fail = () => reject(new Error('upload'))
    request.open('PUT', url)
    for (const [name, value] of Object.entries(headers)) request.setRequestHeader(name, value)
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(Math.min(99, Math.floor((event.loaded / event.total) * 100)))
    }
    request.onload = () => (request.status >= 200 && request.status < 300 ? resolve() : fail())
    request.onerror = fail
    request.onabort = fail
    request.onloadend = () => signal?.removeEventListener('abort', abort)
    if (signal?.aborted) return fail()
    signal?.addEventListener('abort', abort)
    request.send(file)
  })
}

/** 파일 하나를 올린다. 예외를 던지지 않는다. 100%는 서버 검사까지 끝났다는 뜻이다. */
export async function uploadFile(file: File, options: UploadOptions = {}): Promise<UploadResult> {
  try {
    const ready = await prepare(file.name, file.size, options.imageOnly ?? false)
    if (!ready.ok) return ready
    await put(ready.target.url, ready.target.headers, file, options)
    const done = await finish(ready.id)
    if (done.ok) options.onProgress?.(100)
    return done
  } catch {
    return { ok: false, error: { code: 'network', message: `"${file.name}"을 올리지 못했습니다. 다시 시도해 주세요.` } }
  }
}
