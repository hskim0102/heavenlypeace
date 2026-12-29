import { drizzle } from 'drizzle-orm/postgres-js'
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core'
import postgres from 'postgres'
import * as schema from './schema'

/** 앱은 postgres-js, 시험은 메모리 PGlite를 쓴다. 트랜잭션 안에서는 반드시 넘겨받은 tx를 쓴다. */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>

/** 개발 DB의 포트. 화면 시험은 다른 포트의 따로 만든 DB를 쓴다. */
export const LOCAL_DB_PORT = Number(process.env.DEV_DB_PORT || 54329)
export const LOCAL_DATABASE_URL = `postgres://postgres@127.0.0.1:${LOCAL_DB_PORT}/postgres`

export function databaseUrl(): string {
  const url = process.env.DATABASE_URL
  if (url) return url
  if (process.env.NODE_ENV === 'production') throw new Error('DATABASE_URL이 없습니다.')
  return LOCAL_DATABASE_URL
}

export const isLocalUrl = (url: string): boolean => ['127.0.0.1', 'localhost', '[::1]'].includes(new URL(url).hostname)

export function connect(url: string, max = 5) {
  // 개발 DB(PGlite)는 연결이 하나뿐이다. 쉬면 바로 놓아서 시드 같은 다른 명령이 끼어들 수 있게 한다.
  const local = isLocalUrl(url) && new URL(url).port === String(LOCAL_DB_PORT)
  // Supabase 트랜잭션 풀러는 prepared statement를 지원하지 않는다.
  const client = postgres(url, { prepare: false, max: local ? 1 : max, idle_timeout: local ? 1 : 30, connect_timeout: local ? 30 : 10, onnotice: () => {} })
  return { db: drizzle(client, { schema, casing: 'snake_case' }) as unknown as Db, close: () => client.end({ timeout: 5 }) }
}

const holder = globalThis as unknown as { __hpDb?: Db }
export const getDb = (): Db => (holder.__hpDb ??= connect(databaseUrl()).db)

/** 중복 저장이면 true. Drizzle은 원래 오류를 cause에 담는다. */
export function isUniqueViolation(error: unknown): boolean {
  const cause = (error as { cause?: { code?: string } } | null)?.cause
  return cause?.code === '23505' || (error as { code?: string } | null)?.code === '23505'
}

/** Drizzle 오류 메시지에는 이메일이나 본문 같은 값이 그대로 들어 있어 기록에 남기지 않는다. */
export function safeError(error: unknown): Error {
  if (error instanceof Error && error.name === 'DrizzleQueryError' || (error as { query?: string })?.query) {
    const code = (error as { cause?: { code?: string } }).cause?.code ?? '알 수 없음'
    const safe = new Error(`DB 오류 (${code})`)
    safe.stack = `${safe.message}\n${(error as Error).stack?.split('\n').filter((line) => /^\s+at /.test(line)).join('\n') ?? ''}`
    return safe
  }
  return error instanceof Error ? error : new Error('알 수 없는 오류')
}
