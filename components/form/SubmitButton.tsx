'use client'

export function SubmitButton({ pending, label, pendingLabel = '저장하는 중', className = 'btn' }: { pending: boolean; label: string; pendingLabel?: string; className?: string }) {
  return (
    <>
      <button type="submit" className={className} aria-disabled={pending || undefined} onClick={(e) => { if (pending) e.preventDefault() }}>{pending ? pendingLabel : label}</button>
      <span className="sr" role="status">{pending ? pendingLabel : ''}</span>
    </>
  )
}
