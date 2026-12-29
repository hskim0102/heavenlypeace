'use client'

import Link from 'next/link'

export default function ErrorPage({ retry }: { error: Error; retry: () => void }) {
  return (
    <>
      <div className="top short"><div className="wrap title"><h1>화면을 불러오지 못했습니다</h1></div></div>
      <div className="wrap pad">
        <p>잠시 뒤 다시 시도해 주세요.</p>
        <p className="acts" style={{ marginTop: 28 }}>
          <button type="button" className="btn" onClick={() => retry()}>다시 시도</button>
          <Link className="btn line" href="/">첫 화면으로</Link>
        </p>
      </div>
    </>
  )
}
