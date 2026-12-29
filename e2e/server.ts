// 시험할 때마다 빈 DB로 시작한다.
import { rmSync } from 'node:fs'

rmSync('.data/e2e', { recursive: true, force: true })
await import('../scripts/dev')
