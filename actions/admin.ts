'use server'

import { revalidatePath } from 'next/cache'
import * as admin from '@/lib/admin/service'
import type { Ctx } from '@/lib/context'
import type { FormResult, ResetLinkResult } from '@/lib/contracts'
import * as events from '@/lib/events/service'
import { SERVER_ERROR } from '@/lib/form'
import { run } from '@/lib/session/current'
import { siteUrl } from '@/lib/site/url'
import { purge } from '@/lib/storage/files'
import { getStore } from '@/lib/storage/store'

const save = (work: (ctx: Ctx) => Promise<FormResult>): Promise<FormResult> =>
  run(async (ctx) => {
    const result = await work(ctx)
    if (result.ok) revalidatePath('/', 'layout')
    return result
  })

export async function approveMember(_prev: FormResult | null, form: FormData): Promise<FormResult> {
  return save((ctx) => admin.approveMember(ctx, form))
}
export async function rejectMember(_prev: FormResult | null, form: FormData): Promise<FormResult> {
  return save((ctx) => admin.rejectMember(ctx, form))
}
export async function changeRole(_prev: FormResult | null, form: FormData): Promise<FormResult> {
  return save((ctx) => admin.changeRole(ctx, form))
}
export async function deleteMember(_prev: FormResult | null, form: FormData): Promise<FormResult> {
  return save((ctx) => admin.deleteMember(ctx, form))
}
export async function saveBoard(_prev: FormResult | null, form: FormData): Promise<FormResult> {
  return save((ctx) => admin.saveBoard(ctx, form))
}
export async function saveEvent(_prev: FormResult | null, form: FormData): Promise<FormResult> {
  return save((ctx) => events.saveEvent(ctx, form))
}
export async function deleteEvent(_prev: FormResult | null, form: FormData): Promise<FormResult> {
  return save((ctx) => events.deleteEvent(ctx, form))
}
export async function saveSettings(_prev: FormResult | null, form: FormData): Promise<FormResult> {
  return save(async (ctx) => {
    const { result, removedFiles = [] } = await admin.saveSettings(ctx, form)
    if (removedFiles.length) await purge(ctx.db, getStore(), removedFiles, ctx.now)
    return result
  })
}

/** 링크는 이 응답에만 있다. 다시 볼 수 없다. */
export async function createResetLink(userId: string): Promise<ResetLinkResult> {
  const result = await run((ctx) => admin.createResetLink(ctx, String(userId), siteUrl()) as Promise<ResetLinkResult & FormResult>)
  return 'url' in result ? (result as ResetLinkResult) : { ...SERVER_ERROR, ...result, ok: false }
}
