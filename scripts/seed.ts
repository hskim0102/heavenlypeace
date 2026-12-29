import { loadEnv, withDb } from './env'
import { seedBoards } from './seed-boards'

loadEnv()
await withDb(async (db) => console.log(`게시판 ${await seedBoards(db)}개를 새로 만들었습니다.`))
