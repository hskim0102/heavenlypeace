import type { Metadata, Viewport } from 'next'
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css'
import '@/styles/tokens.css'
import '@/styles/base.css'
import '@/styles/form.css'
import '@/styles/prose.css'
import '@/styles/site.css'
import '@/styles/home.css'
import '@/styles/motion.css'
import { SiteFooter } from '@/components/site/SiteFooter'
import { SiteHeader } from '@/components/site/SiteHeader'
import { getChrome } from '@/lib/site/queries'

export const metadata: Metadata = {
  title: { default: '하늘평화교회', template: '%s | 하늘평화교회' },
  description: '하늘평화교회 홈페이지입니다.',
}
export const viewport: Viewport = { themeColor: '#ffffff' }

// 첫 그리기 전에 저장해 둔 글자 크기를 적용한다
const early = `try{var r=document.documentElement,s=localStorage.getItem('hp-read');if(s==='2'||s==='3')r.dataset.read=s}catch(e){}`

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { viewer, menu, church } = await getChrome()
  return (
    <html lang="ko" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: early }} /></head>
      <body>
        <a className="skip" href="#main">본문으로 바로가기</a>
        <SiteHeader viewer={viewer} menu={menu} church={church} />
        <main id="main" tabIndex={-1}>{children}</main>
        <SiteFooter church={church} role={viewer.role} menu={menu} />
      </body>
    </html>
  )
}
