// 개발 DB와 개발용 첨부를 모두 지운다. 운영에는 쓰지 않는다.
import { rmSync } from 'node:fs'
import { createServer } from 'node:net'

if (process.env.NODE_ENV === 'production') {
  console.error('운영에서는 실행하지 않습니다.')
  process.exit(1)
}
const guard = createServer()
await new Promise<void>((resolve, reject) => guard.once('error', reject).listen(54328, '127.0.0.1', resolve)).catch(() => {
  console.error('개발 DB가 켜져 있습니다. npm run dev를 끈 뒤 다시 실행해 주세요.')
  process.exit(1)
})
for (const folder of ['.data/pg', '.data/files']) rmSync(folder, { recursive: true, force: true })
guard.close()
console.log('개발 DB를 비웠습니다. npm run dev를 실행하면 새로 만들어집니다.')
