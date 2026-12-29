import type { ReactNode } from 'react'
import { Sky } from '@/components/site/Sky'
import s from './auth.module.css'

export function AuthLayout({ title, lead, form, children }: { title: string; lead?: ReactNode; form?: ReactNode; children?: ReactNode }) {
  return (
    <div className={s.page}>
      <div className={s.text}>
        <h1>{title}</h1>
        {lead && <p className={s.lead}>{lead}</p>}
        {children}
        {form && <div className={s.form}>{form}<noscript><p className="notebox">이 화면을 쓰려면 브라우저에서 JavaScript를 켜 주세요.</p></noscript></div>}
      </div>
      <div className={s.photo}><Sky scene="day" eager /></div>
    </div>
  )
}
