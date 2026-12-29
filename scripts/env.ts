import { existsSync } from 'node:fs'
import { connect, databaseUrl, isLocalUrl, type Db } from '../lib/db/client'

/** Next.js처럼 .env.local과 .env를 읽는다. 이미 있는 환경 변수는 바꾸지 않는다. */
export function loadEnv() {
  for (const file of ['.env.local', '.env']) if (existsSync(file)) process.loadEnvFile(file)
}

export const isLocal = isLocalUrl

/** DB에 연결해 일을 하고 끊는다. 실패하면 이유만 보이고 종료 코드 1로 끝난다. */
export async function withDb(work: (db: Db, url: string) => Promise<void>, url = databaseUrl()) {
  const { db, close } = connect(url, 1)
  try {
    await work(db, url)
  } catch (error) {
    const code = (error as { cause?: { code?: string } }).cause?.code ?? (error as { code?: string }).code
    if (code === 'ECONNREFUSED') console.error(isLocal(url) ? '개발 DB가 꺼져 있습니다. 다른 창에서 npm run dev를 먼저 실행해 주세요.' : 'DB에 연결하지 못했습니다.')
    else console.error(code ? `DB 오류 (${code})` : error instanceof Error ? error.message : '알 수 없는 오류')
    process.exitCode = 1
  } finally {
    await close()
  }
}
