import { and, eq, gt, lt, ne } from 'drizzle-orm'
import type { Db } from '@/lib/db/client'
import { sessions, users } from '@/lib/db/schema'
import type { MemberRole } from '@/lib/permissions'
import { newToken, sha256 } from './tokens'

const DAY = 86_400_000
const IDLE = 30 * DAY
const ABSOLUTE = 90 * DAY

export type NewSession = { token: string; expiresAt: Date }
export type SessionUser = { id: string; name: string; email: string; role: MemberRole; sessionHash: string }

export async function createSession(db: Db, userId: string, now: Date): Promise<NewSession> {
  const token = newToken()
  const expiresAt = new Date(now.getTime() + ABSOLUTE)
  await db.insert(sessions).values({ tokenHash: sha256(token), userId, createdAt: now, lastSeenAt: now, expiresAt })
  return { token, expiresAt }
}

/** 역할은 세션이 아니라 users에서 매번 읽으므로 바뀌면 다음 요청부터 적용된다. */
export async function findSession(db: Db, token: string, now: Date): Promise<SessionUser | null> {
  const hash = sha256(token)
  const [row] = await db
    .select({ id: users.id, name: users.name, email: users.email, role: users.role, lastSeenAt: sessions.lastSeenAt })
    .from(sessions).innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.tokenHash, hash), gt(sessions.expiresAt, now), gt(sessions.lastSeenAt, new Date(now.getTime() - IDLE))))
  if (!row) return null
  const { lastSeenAt, ...user } = row
  if (now.getTime() - lastSeenAt.getTime() > DAY) await db.update(sessions).set({ lastSeenAt: now }).where(eq(sessions.tokenHash, hash))
  return { ...user, sessionHash: hash }
}

export const deleteSession = async (db: Db, hash: string) => { await db.delete(sessions).where(eq(sessions.tokenHash, hash)) }
export const deleteSessions = async (db: Db, userId: string, exceptHash?: string) => {
  await db.delete(sessions).where(and(eq(sessions.userId, userId), exceptHash ? ne(sessions.tokenHash, exceptHash) : undefined))
}
export const deleteExpiredSessions = async (db: Db, now: Date) => { await db.delete(sessions).where(lt(sessions.expiresAt, now)) }
