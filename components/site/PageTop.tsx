import type { ReactNode } from 'react'
import type { Scene } from './scenes'
import { Sky } from './Sky'
import { ToTop } from './ToTop'

/** scene을 주면 제목이 하늘 사진 위에 놓인다. 공개 화면에만 쓴다. */
export function PageTop({ title, group, action, narrow, scene }: { title: ReactNode; group?: string; action?: ReactNode; narrow?: boolean; scene?: Scene }) {
  return (
    <div className={scene ? 'top with-sky' : 'top'}>
      <div className={scene ? 'banner' : undefined}>
        {scene && <Sky scene={scene} eager />}
        <div className="wrap">
          <div className={narrow ? 'title narrow' : 'title'}>
            <div>{scene && <p className="kicker">{group ?? '하늘평화교회'}</p>}<h1>{title}</h1></div>
            {action}
          </div>
        </div>
      </div>
      {scene && <ToTop />}
    </div>
  )
}
