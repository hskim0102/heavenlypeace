'use server'

import { revalidatePath } from 'next/cache'
import * as board from '@/lib/boards/service'
import type { FormResult } from '@/lib/contracts'
import { getContext, run } from '@/lib/session/current'
import { purge } from '@/lib/storage/files'
import { getStore } from '@/lib/storage/store'

export async function savePost(_prev: FormResult | null, form: FormData): Promise<FormResult> {
  return run(async (ctx) => {
    const { result, removedFiles = [] } = await board.savePost(ctx, form)
    if (removedFiles.length) await purge(ctx.db, getStore(), removedFiles, ctx.now)
    if (result.ok) revalidatePath('/', 'layout')
    return result
  })
}

export async function deletePost(_prev: FormResult | null, form: FormData): Promise<FormResult> {
  return run(async (ctx) => {
    const { result, removedFiles = [] } = await board.deletePost(ctx, form)
    if (removedFiles.length) await purge(ctx.db, getStore(), removedFiles, ctx.now)
    if (result.ok) revalidatePath('/', 'layout')
    return result
  })
}

export async function saveComment(_prev: FormResult | null, form: FormData): Promise<FormResult> {
  return run(async (ctx) => {
    const result = await board.saveComment(ctx, form)
    if (result.ok) revalidatePath('/', 'layout')
    return result
  })
}

export async function deleteComment(_prev: FormResult | null, form: FormData): Promise<FormResult> {
  return run(async (ctx) => {
    const result = await board.deleteComment(ctx, form)
    if (result.ok) revalidatePath('/', 'layout')
    return result
  })
}

/** 글을 연 뒤 한 번 부른다. 실패해도 화면에는 영향이 없다. */
export async function recordView(postId: number): Promise<void> {
  try {
    await board.recordView(await getContext(), postId)
  } catch {
    // 조회수는 정확하지 않아도 된다.
  }
}
