import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'

type Common = { label: string; name: string; hint?: ReactNode; error?: string }

export function useField(name: string, hint?: ReactNode, error?: string) {
  const id = useId()
  return {
    id, hintId: `${id}h`, errId: `${id}e`,
    aria: { id, name, 'aria-invalid': error ? true : undefined, 'aria-describedby': [hint && `${id}h`, error && `${id}e`].filter(Boolean).join(' ') || undefined } as const,
  }
}

export function Field({ label, name, hint, error, ...rest }: Common & InputHTMLAttributes<HTMLInputElement>) {
  const f = useField(name, hint, error)
  return <Shell label={label} hint={hint} error={error} f={f}><input className="input" {...rest} {...f.aria} /></Shell>
}
export function TextField({ label, name, hint, error, ...rest }: Common & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const f = useField(name, hint, error)
  return <Shell label={label} hint={hint} error={error} f={f}><textarea className="input" {...rest} {...f.aria} /></Shell>
}
export function SelectField({ label, name, hint, error, children, ...rest }: Common & SelectHTMLAttributes<HTMLSelectElement>) {
  const f = useField(name, hint, error)
  return <Shell label={label} hint={hint} error={error} f={f}><select className="input" {...rest} {...f.aria}>{children}</select></Shell>
}

export function Shell({ label, hint, error, f, children }: { label: string; hint?: ReactNode; error?: string; f: ReturnType<typeof useField>; children: ReactNode }) {
  return (
    <div className="field">
      <label htmlFor={f.id}>{label}</label>
      {hint && <p className="hint" id={f.hintId}>{hint}</p>}
      {children}
      {error && <p className="err" id={f.errId}>{error}</p>}
    </div>
  )
}
