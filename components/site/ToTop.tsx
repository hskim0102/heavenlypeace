/** 맨 위로. 둘레의 선은 읽은 만큼 채워진다(motion.css). */
export function ToTop() {
  return (
    <a className="to-top" href="#">
      <svg viewBox="0 0 52 52" width="52" height="52" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="26" cy="26" r="24.500" pathLength="1" />
        <path d="M26 34V18.500M19.500 25l6.500-6.500 6.500 6.500" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="sr">맨 위로</span>
    </a>
  )
}
