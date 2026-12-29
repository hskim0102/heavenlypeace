import { migrate } from 'drizzle-orm/postgres-js/migrator'
import type { Db } from '../lib/db/client'

export const migrateDb = (db: Db): Promise<void> => migrate(db as unknown as Parameters<typeof migrate>[0], { migrationsFolder: './drizzle' })
