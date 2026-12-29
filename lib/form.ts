import type { FormResult } from '@/lib/contracts'

export const text = (form: FormData, name: string): string => {
  const value = form.get(name)
  // PostgreSQL은 NUL 문자를 저장하지 못한다.
  return typeof value === 'string' ? value.replaceAll('\0', '') : ''
}
export const line = (form: FormData, name: string): string => text(form, name).replace(/\s+/g, ' ').trim()
export const checked = (form: FormData, name: string): boolean => form.get(name) === 'on'

export const parseId = (value: string): number | null =>
  /^[1-9]\d{0,9}$/.test(value) && Number(value) <= 2_147_483_647 ? Number(value) : null
export const isUuid = (value: string): boolean =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)

export class Errors {
  readonly fields: Record<string, string> = {}
  add(name: string, message: string) { this.fields[name] ??= message }
  get any() { return Object.keys(this.fields).length > 0 }
}

export const invalid = (errors: Errors, values?: Record<string, string>): FormResult =>
  ({ ok: false, message: '입력한 내용을 확인해 주세요.', fieldErrors: errors.fields, ...(values && { values }) })
export const SESSION_LOST: FormResult = {
  ok: false, reason: 'session',
  message: '로그인이 풀렸습니다. 쓰신 내용은 그대로 있습니다. 새 창에서 로그인한 뒤 다시 눌러 주세요.',
}
export const forbidden = (message = '이 작업을 할 권한이 없습니다.'): FormResult => ({ ok: false, reason: 'forbidden', message })
export const notFound = (message: string): FormResult => ({ ok: false, reason: 'notfound', message })
export const SAVED: FormResult = { ok: true, message: '저장했습니다.' }
export const SERVER_ERROR: FormResult = {
  ok: false, message: '저장하지 못했습니다. 쓰신 내용은 그대로 있습니다. 잠시 뒤 다시 눌러 주세요.',
}
/** 로그인하지 않았으면 session, 로그인했지만 권한이 없으면 forbidden */
export const denied = (actor: unknown, message?: string): FormResult => (actor === null ? SESSION_LOST : forbidden(message))
