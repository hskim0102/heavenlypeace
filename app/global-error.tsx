'use client'

export default function GlobalError() {
  return (
    <html lang="ko">
      <body style={{ margin: 0, padding: '15vh 24px', font: '17px/1.75 "Malgun Gothic", "Apple SD Gothic Neo", sans-serif', color: '#171e25', background: '#ffffff', wordBreak: 'keep-all' }}>
        <title>화면을 불러오지 못했습니다 | 하늘평화교회</title>
        <main style={{ maxWidth: 640, margin: '0 auto' }}>
          <h1>화면을 불러오지 못했습니다</h1>
          <p>잠시 뒤 다시 시도해 주세요.</p>
          <button type="button" onClick={() => location.reload()} style={{ minHeight: 52, padding: '0 26px', font: 'inherit', fontWeight: 600, color: '#fff', background: '#10161c', border: 0, borderRadius: 999 }}>다시 시도</button>
        </main>
      </body>
    </html>
  )
}
