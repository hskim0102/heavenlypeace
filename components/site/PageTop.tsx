import type { ReactNode } from 'react'

export function PageTop({ title, action, narrow }: { title: ReactNode; action?: ReactNode; narrow?: boolean }) {
  return (
    <div className="top">
      <div className="wrap">
        <div className={narrow ? 'title narrow' : 'title'}>
          <h1>{title}</h1>
          {action}
        </div>
      </div>
    </div>
  )
}
