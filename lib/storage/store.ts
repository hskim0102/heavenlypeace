import { createReadStream } from 'node:fs'
import { mkdir, open, rm, stat, writeFile, rename } from 'node:fs/promises'
import path from 'node:path'
import { Readable } from 'node:stream'
import { createClient } from '@supabase/supabase-js'

export type UploadTarget = { url: string; headers: Record<string, string> }
export type StoredFile = { size: number; stream: ReadableStream<Uint8Array> }

/** 로컬 폴더와 Supabase가 같은 모양을 갖는다. key는 서버가 만든 것만 쓴다. */
export interface FileStore {
  /** 브라우저가 파일을 PUT할 주소 */
  uploadTarget(id: string): Promise<UploadTarget>
  put(key: string, bytes: Uint8Array, mime: string): Promise<void>
  /** 없으면 null. max를 넘으면 'too-large' */
  read(key: string, max: number): Promise<Buffer | 'too-large' | null>
  open(key: string): Promise<StoredFile | null>
  /** 이미 없는 파일은 오류가 아니다 */
  remove(keys: string[]): Promise<void>
}

export const incomingKey = (id: string) => `incoming/${id}`
export const finalKeys = (id: string) => ({ full: `files/${id}/full.webp`, thumb: `files/${id}/thumb.webp`, document: `files/${id}/document` })
export const allKeys = (id: string) => [incomingKey(id), ...Object.values(finalKeys(id))]

const isMissing = (error: unknown) => (error as { code?: string }).code === 'ENOENT'

export class LocalStore implements FileStore {
  private readonly root: string
  constructor(root: string) { this.root = path.resolve(root) }

  private file(key: string) {
    if (!/^(incoming|files)\/[0-9a-f-]{36}(\/[a-z.]+)?$/.test(key)) throw new Error('잘못된 파일 위치')
    return path.join(this.root, ...key.split('/'))
  }
  async uploadTarget(id: string): Promise<UploadTarget> {
    return { url: `/api/uploads/${id}`, headers: { 'Content-Type': 'application/octet-stream' } }
  }
  async put(key: string, bytes: Uint8Array) {
    const file = this.file(key)
    await mkdir(path.dirname(file), { recursive: true })
    const temp = `${file}.${process.pid}.${Date.now()}.part`
    await writeFile(temp, bytes)
    await rename(temp, file)
  }
  async read(key: string, max: number) {
    try {
      const handle = await open(this.file(key), 'r')
      try {
        return (await handle.stat()).size > max ? 'too-large' as const : await handle.readFile()
      } finally {
        await handle.close()
      }
    } catch (error) {
      if (isMissing(error)) return null
      throw error
    }
  }
  async open(key: string): Promise<StoredFile | null> {
    try {
      const { size } = await stat(this.file(key))
      return { size, stream: Readable.toWeb(createReadStream(this.file(key))) as ReadableStream<Uint8Array> }
    } catch (error) {
      if (isMissing(error)) return null
      throw error
    }
  }
  async remove(keys: string[]) {
    const folders = new Set<string>()
    for (const key of keys) {
      await rm(this.file(key), { force: true })
      if (key.startsWith('files/')) folders.add(path.dirname(this.file(key)))
    }
    for (const folder of folders) await rm(folder, { recursive: true, force: true })
  }
}

export class SupabaseStore implements FileStore {
  private readonly bucket
  constructor(url: string, secretKey: string, bucket: string) {
    this.bucket = createClient(url, secretKey, { auth: { persistSession: false, autoRefreshToken: false } }).storage.from(bucket)
  }
  async uploadTarget(id: string): Promise<UploadTarget> {
    const { data, error } = await this.bucket.createSignedUploadUrl(incomingKey(id))
    if (error) throw new Error(`저장소 오류: ${error.name}`)
    return { url: data.signedUrl, headers: { 'Content-Type': 'application/octet-stream' } }
  }
  async put(key: string, bytes: Uint8Array, mime: string) {
    const { error } = await this.bucket.upload(key, bytes, { contentType: mime, upsert: true })
    if (error) throw new Error(`저장소 오류: ${error.name}`)
  }
  async read(key: string, max: number) {
    const file = await this.open(key)
    if (!file) return null
    const reader = file.stream.getReader()
    const parts: Uint8Array[] = []
    let size = 0
    for (;;) {
      const { done, value } = await reader.read()
      if (done) return Buffer.concat(parts)
      size += value.byteLength
      if (size > max) {
        await reader.cancel()
        return 'too-large' as const
      }
      parts.push(value)
    }
  }
  async open(key: string): Promise<StoredFile | null> {
    const { data: signed, error } = await this.bucket.createSignedUrl(key, 60)
    if (error) return null
    // 서버 안에서만 쓰는 주소다. 브라우저에는 보내지 않는다.
    const response = await fetch(signed.signedUrl, { cache: 'no-store' })
    if (response.status === 400 || response.status === 404) return null
    if (!response.ok || !response.body) throw new Error(`저장소 응답 ${response.status}`)
    return { size: Number(response.headers.get('content-length') ?? 0), stream: response.body }
  }
  async remove(keys: string[]) {
    const { error } = await this.bucket.remove(keys)
    if (error) throw new Error(`저장소 오류: ${error.name}`)
  }
}

let store: FileStore | undefined
export function getStore(): FileStore {
  if (store) return store
  const { FILE_STORAGE, FILE_DIR, SUPABASE_URL, SUPABASE_SECRET_KEY, SUPABASE_BUCKET, NODE_ENV } = process.env
  if (FILE_STORAGE === 'supabase') {
    if (!SUPABASE_URL || !SUPABASE_SECRET_KEY || !SUPABASE_BUCKET) throw new Error('Supabase 저장소 환경 변수가 없습니다.')
    return (store = new SupabaseStore(SUPABASE_URL, SUPABASE_SECRET_KEY, SUPABASE_BUCKET))
  }
  if (NODE_ENV === 'production' && (FILE_STORAGE !== 'local' || !FILE_DIR)) throw new Error('FILE_STORAGE 설정이 필요합니다.')
  return (store = new LocalStore(FILE_DIR || '.data/files'))
}
