'use client'

import { useId, useRef, type ReactNode } from 'react'

/** 누르면 한 번 더 묻는 버튼. 확인창의 첫 초점은 취소에 있다. */
export function ConfirmButton({ children, text, confirmLabel, onConfirm, className = 'txt del', busy, danger = true }: {
  children: ReactNode; text: string; confirmLabel: string; onConfirm: () => void; className?: string; busy?: boolean; danger?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  return (
    <>
      <button type="button" className={className} aria-disabled={busy || undefined} onClick={() => !busy && ref.current?.showModal()}>{children}</button>
      <dialog ref={ref} className="confirm" aria-labelledby={id}>
        <p id={id}>{text}</p>
        <div className="acts">
          <button type="button" className="btn line" autoFocus onClick={() => ref.current?.close()}>취소</button>
          <button type="button" className={danger ? 'btn danger' : 'btn'} onClick={() => { ref.current?.close(); onConfirm() }}>{confirmLabel}</button>
        </div>
      </dialog>
    </>
  )
}
