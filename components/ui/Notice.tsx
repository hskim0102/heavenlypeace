import Link from 'next/link'
import { PageTop } from '@/components/site/PageTop'

/** 권한 없음, 없는 글, 없는 주소, 서버 오류가 함께 쓰는 모양 */
export function Notice({ title, text, href, action }: { title: string; text?: string; href: string; action: string }) {
  return (
    <>
      <PageTop title={title} />
      <div className="wrap pad">
        {text && <p>{text}</p>}
        <p style={{ marginTop: 28 }}><Link className="btn line" href={href}>{action}</Link></p>
      </div>
    </>
  )
}
