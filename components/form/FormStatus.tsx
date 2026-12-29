'use client'

import type { FormResult } from '@/lib/contracts'

function text(r: FormResult) {
  if (r.reason === 'session') return r.message ?? '로그인이 풀렸습니다. 쓰신 내용은 그대로 있습니다. 새 창에서 로그인한 뒤 다시 눌러 주세요.'
  if (r.message) return r.message
  if (r.reason === 'locked') return `여러 번 실패했습니다. ${Math.max(1, Math.ceil((r.retryAfterSec ?? 60) / 60))}분 뒤에 다시 시도해 주세요.`
  if (r.reason === 'forbidden') return '이 일을 할 권한이 없습니다. 쓰신 내용은 그대로 있습니다.'
  if (r.reason === 'notfound') return '대상을 찾을 수 없습니다. 이미 지워졌을 수 있습니다.'
  if (r.fieldErrors) return '표시된 칸을 확인해 주세요.'
  return r.ok ? '' : '저장하지 못했습니다. 잠시 뒤 다시 눌러 주세요.'
}

/** 저장 결과. 성공은 조용히, 실패는 바로 읽힌다. */
export function FormStatus({ result }: { result: FormResult | null }) {
  const message = result ? text(result) : ''
  return (
    <div className={message ? 'status on' : 'status'}>
      <p role="status" className={result?.ok && message ? 'notebox' : undefined}>{result?.ok ? message : ''}</p>
      <div role="alert">
        {result && !result.ok && (
          <p className="notebox bad">{message}{result.reason === 'session' && <> <a className="txt" href="/login" target="_blank">새 창에서 로그인</a></>}</p>
        )}
      </div>
    </div>
  )
}
