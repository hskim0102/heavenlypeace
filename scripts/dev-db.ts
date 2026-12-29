// 개발용 DB 서버. PGlite 폴더는 이 프로세스만 연다. 두 곳에서 열면 자료가 조용히 사라진다.
import { mkdirSync } from 'node:fs'
import { connect as dial, createServer, type Socket } from 'node:net'
import { PGlite } from '@electric-sql/pglite'
import { PGLiteSocketServer } from '@electric-sql/pglite-socket'
import { LOCAL_DB_PORT } from '../lib/db/client'

const HOST = '127.0.0.1'
const PORT = LOCAL_DB_PORT
const GUARD_PORT = PORT - 1
const INNER_PORT = PORT - 2
const FOLDER = process.env.DEV_DB_DIR || '.data/pg'

// 폴더를 열기 전에 포트를 먼저 잡아 두 번째 실행을 막는다.
const guard = createServer((socket) => socket.destroy())
await new Promise<void>((resolve, reject) => guard.once('error', reject).listen(GUARD_PORT, HOST, resolve)).catch(() => {
  console.error('개발 DB가 이미 켜져 있습니다.')
  process.exit(3)
})

mkdirSync(FOLDER, { recursive: true })
const db = await PGlite.create(FOLDER)
const server = new PGLiteSocketServer({ db, host: HOST, port: INNER_PORT, maxConnections: 1 })
await server.start()

// PGlite는 연결이 하나뿐이다. 여러 접속을 섞어 보내면 다른 조회의 결과가 돌아올 수 있어,
// 한 번에 한 접속만 통과시키고 나머지는 앞 접속이 끊길 때까지 기다리게 한다.
const waiting: Socket[] = []
let busy = false
function admit() {
  if (busy) return
  const client = waiting.shift()
  if (!client) return
  if (client.destroyed) return admit()
  busy = true
  const inner = dial(INNER_PORT, HOST)
  inner.on('error', () => client.destroy())
  client.on('error', () => inner.destroy())
  client.pipe(inner).pipe(client)
  client.once('close', () => inner.destroy())
  inner.once('close', () => {
    client.destroy()
    // 트랜잭션 도중에 끊겼을 수 있다.
    void db.exec('rollback').catch(() => {}).finally(() => { busy = false; admit() })
  })
}
const front = createServer({ pauseOnConnect: true }, (client) => {
  client.on('error', () => client.destroy())
  waiting.push(client)
  admit()
})
await new Promise<void>((resolve, reject) => front.once('error', reject).listen(PORT, HOST, resolve))
console.log(`개발 DB 준비됨 (${HOST}:${PORT})`)
process.send?.('ready')

let closing = false
async function stop() {
  if (closing) return
  closing = true
  await server.stop().catch(() => {})
  await db.close().catch(() => {})
  process.exit(0)
}
process.on('SIGINT', stop)
process.on('SIGTERM', stop)
process.on('disconnect', stop) // npm run dev가 끝나면 함께 끝난다
process.on('message', (message) => { if (message === 'stop') void stop() })
