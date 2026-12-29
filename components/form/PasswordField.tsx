'use client'

import { useState } from 'react'
import { Shell, useField } from './Field'

export function PasswordField({ label, name, hint, error, autoComplete }: { label: string; name: string; hint?: string; error?: string; autoComplete: 'current-password' | 'new-password' }) {
  const [shown, setShown] = useState(false)
  const f = useField(name, hint, error)
  return (
    <Shell label={label} hint={hint} error={error} f={f}>
      <div className="withbtn">
        <input className="input" type={shown ? 'text' : 'password'} autoComplete={autoComplete} autoCapitalize="none" spellCheck={false} {...f.aria} />
        <button type="button" onClick={() => setShown(!shown)}>{shown ? '숨기기' : '보기'}<span className="sr">: {label}</span></button>
      </div>
    </Shell>
  )
}
