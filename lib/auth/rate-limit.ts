import { and, asc, eq, gt, inArray, lt } from 'drizzle-orm'
import type { Db } from '@/lib/db/client'
import { loginAttempts } from '@/lib/db/schema'
import { sha256 } from './tokens'

export type Bucket = { key: string; limit: number; windowSec: number }
type Reservation = { ok: true; ids: number[] } | { ok: false; retryAfterSec: number }

/**
 * 시도를 먼저 기록한 뒤 센다. 동시에 많이 보내도 한도를 넘지 못한다.
 * 막힌 시도의 기록은 지워서, 기다리는 사람의 잠금이 계속 늘어나지 않게 한다.
 */
export async function reserve(db: Db, buckets: Bucket[], now: Date): Promise<Reservation> {
  const mine = await db.insert(loginAttempts)
    .values(buckets.map((bucket) => ({ bucket: sha256(bucket.key), createdAt: now }))).returning({ id: loginAttempts.id })
  const ids = mine.map((row) => row.id)
  let retryAfterSec = 0
  for (const { key, limit, windowSec } of buckets) {
    const since = new Date(now.getTime() - windowSec * 1000)
    const rows = await db.select({ createdAt: loginAttempts.createdAt }).from(loginAttempts)
      .where(and(eq(loginAttempts.bucket, sha256(key)), gt(loginAttempts.createdAt, since)))
      .orderBy(asc(loginAttempts.createdAt)).limit(limit + 1)
    if (rows.length > limit) {
      retryAfterSec = Math.max(retryAfterSec, Math.ceil((rows[0]!.createdAt.getTime() - since.getTime()) / 1000), 1)
    }
  }
  if (retryAfterSec === 0) return { ok: true, ids }
  await release(db, ids)
  return { ok: false, retryAfterSec }
}

export const release = async (db: Db, ids: number[]) => { if (ids.length) await db.delete(loginAttempts).where(inArray(loginAttempts.id, ids)) }
export const clearBucket = async (db: Db, key: string) => { await db.delete(loginAttempts).where(eq(loginAttempts.bucket, sha256(key))) }
export const deleteOldAttempts = async (db: Db, now: Date) => {
  await db.delete(loginAttempts).where(lt(loginAttempts.createdAt, new Date(now.getTime() - 86_400_000)))
}

export function waitText(seconds: number): string {
  return seconds < 60 ? `${seconds}초` : `${Math.ceil(seconds / 60)}분`
}
