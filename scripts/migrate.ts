import { databaseUrl } from '../lib/db/client'
import { loadEnv, withDb } from './env'
import { migrateDb } from './migrate-db'

loadEnv()
await withDb(async (db) => {
  await migrateDb(db)
  console.log('마이그레이션을 마쳤습니다.')
}, process.env.MIGRATION_DATABASE_URL || databaseUrl())
