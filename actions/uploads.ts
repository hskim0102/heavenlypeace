'use server'

import { getContext } from '@/lib/session/current'
import { safeError } from '@/lib/db/client'
import { fileFailure, finishUpload, prepareUpload, type Finished, type Prepared } from '@/lib/storage/files'
import { getStore } from '@/lib/storage/store'

// 화면에서는 직접 부르지 않고 lib/client/upload.ts의 uploadFile을 쓴다.

export async function prepare(name: string, size: number, imageOnly: boolean): Promise<Prepared> {
  if (typeof name !== 'string' || typeof size !== 'number') return fileFailure('server')
  try {
    return await prepareUpload(await getContext(), getStore(), { name, size, imageOnly: imageOnly === true })
  } catch (error) {
    console.error(safeError(error))
    return fileFailure('server', name.slice(0, 100))
  }
}

export async function finish(id: string): Promise<Finished> {
  if (typeof id !== 'string') return fileFailure('server')
  try {
    return await finishUpload(await getContext(), getStore(), id)
  } catch (error) {
    console.error(safeError(error))
    return fileFailure('server', '파일')
  }
}
