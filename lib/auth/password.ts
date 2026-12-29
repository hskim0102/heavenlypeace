import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { LIMITS } from '@/lib/contracts'

// OWASP가 제시한 설정 가운데 메모리 64MB짜리. Node 기본 메모리 한도로는 실패해 maxmem을 올린다.
const CURRENT = { ln: 16, r: 8, p: 2 }
const derive = (password: string, salt: Buffer, { ln, r, p }: typeof CURRENT) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(password.normalize('NFKC'), salt, 32, { N: 2 ** ln, r, p, maxmem: 256 * 1024 * 1024 }, (error, key) =>
      error ? reject(error) : resolve(key)))

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16)
  const key = await derive(password, salt, CURRENT)
  return ['scrypt', CURRENT.ln, CURRENT.r, CURRENT.p, salt.toString('base64url'), key.toString('base64url')].join('$')
}

// 없는 이메일도 같은 시간이 걸리게 하는 가짜 값. 어떤 비밀번호와도 맞지 않는다.
const DUMMY = `scrypt$${CURRENT.ln}$${CURRENT.r}$${CURRENT.p}$${Buffer.alloc(16).toString('base64url')}$${Buffer.alloc(32).toString('base64url')}`

export async function verifyPassword(password: string, stored: string | null | undefined): Promise<boolean> {
  const [, ln, r, p, salt, key] = (stored ?? DUMMY).split('$')
  const expected = Buffer.from(key!, 'base64url')
  const actual = await derive(password, Buffer.from(salt!, 'base64url'), { ln: Number(ln), r: Number(r), p: Number(p) })
  return stored != null && timingSafeEqual(actual, expected)
}

const COMMON = ['1234567890', '0123456789', '0987654321', '1q2w3e4r5t', 'qwertyuiop', 'password12', 'password123', 'password1234', 'asdfghjkl;', 'iloveyou12']

export function passwordProblem(password: string, email: string): string | null {
  if (Array.from(password).length < LIMITS.passwordMin) return `비밀번호는 ${LIMITS.passwordMin}자 이상으로 정해 주세요.`
  if (password.length > LIMITS.passwordMax) return `비밀번호는 ${LIMITS.passwordMax}자까지 쓸 수 있습니다.`
  const lower = password.toLowerCase()
  if (lower === email || COMMON.includes(lower) || new Set(lower).size <= 2) return '짐작하기 쉬운 비밀번호입니다. 다른 비밀번호로 정해 주세요.'
  return null
}
