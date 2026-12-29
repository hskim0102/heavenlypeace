'use client'

import { useState } from 'react'

export function CopyButton({ text, label, className = 'btn line' }: { text: string; label: string; className?: string }) {
  const [state, setState] = useState<'idle' | 'done' | 'fail'>('idle')
  return (
    <span>
      <button type="button" className={className} onClick={async () => {
        try { await navigator.clipboard.writeText(text); setState('done') } catch { setState('fail') }
      }}>{label}</button>
      <span role="status" style={{ marginLeft: 12 }}>
        {state === 'done' && '복사했습니다.'}
        {state === 'fail' && '복사하지 못했습니다. 글자를 직접 골라 복사해 주세요.'}
      </span>
    </span>
  )
}
