import type { Visibility, WriteAccess } from '@/lib/contracts'

export const READ: Record<Visibility, string> = { public: '누구나', member: '교인' }
export const WRITE: Record<WriteAccess, string> = { member: '교인', editor: '편집자 이상', admin: '관리자' }
