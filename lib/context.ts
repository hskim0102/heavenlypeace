import type { Db } from '@/lib/db/client'
import type { Actor } from '@/lib/permissions'

/** service 함수가 받는 것. 시험에서는 직접 만들어 넘긴다. */
export type Ctx = { db: Db; actor: Actor; now: Date }
