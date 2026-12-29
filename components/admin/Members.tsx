'use client'

import { useRef, useState } from 'react'
import { approveMember, changeRole, createResetLink, deleteMember, rejectMember } from '@/actions/admin'
import { FormStatus } from '@/components/form/FormStatus'
import { formOf, useSubmit } from '@/components/form/useSubmit'
import { ConfirmButton } from '@/components/ui/ConfirmButton'
import { CopyButton } from '@/components/ui/CopyButton'
import { DateText } from '@/components/ui/DateText'
import { ROLE } from '@/components/ui/roles'
import type { AdminMember, FormResult } from '@/lib/contracts'
import s from './admin.module.css'

const DELETE_TEXT = '이 계정을 삭제할까요? 되돌릴 수 없습니다. 쓴 글과 댓글은 ‘탈퇴한 교인’으로 남습니다.'

export function PendingMember({ m }: { m: AdminMember }) {
  const yes = useSubmit(approveMember)
  // 글이나 댓글을 남긴 대기자는 거절할 수 없어 계정 삭제로 정리한다
  const no = useSubmit(m.hasWritten ? deleteMember : rejectMember)
  const busy = yes.pending || no.pending
  return (
    <li>
      <p className={s.grow}><b>{m.name}</b>{m.email}<small>신청일 <DateText value={m.createdAt} /></small></p>
      <div className={s.acts}>
        <button type="button" className="btn line sm" aria-disabled={busy || undefined} onClick={() => !busy && yes.run(formOf({ userId: m.id }))}>승인<span className="sr">: {m.name}</span></button>
        {m.hasWritten
          ? <ConfirmButton busy={busy} text={DELETE_TEXT} confirmLabel="계정 삭제" onConfirm={() => no.run(formOf({ userId: m.id }))}>계정 삭제<span className="sr">: {m.name}</span></ConfirmButton>
          : <ConfirmButton busy={busy} text={`${m.name} 님의 가입 신청을 거절할까요? 신청 정보가 지워집니다.`} confirmLabel="거절" onConfirm={() => no.run(formOf({ userId: m.id }))}>거절<span className="sr">: {m.name}</span></ConfirmButton>}
      </div>
      <div className={s.status}><FormStatus result={yes.result ?? no.result} /></div>
    </li>
  )
}

export function MemberRow({ m }: { m: AdminMember }) {
  const role = useSubmit(changeRole)
  const del = useSubmit(deleteMember)
  const [picked, setPicked] = useState<string>(m.role)
  const [link, setLink] = useState<string | null>(null)
  const [linkError, setLinkError] = useState<FormResult | null>(null)
  const [making, setMaking] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const busy = role.pending || del.pending || making

  async function makeLink() {
    if (busy) return
    setMaking(true)
    setLinkError(null)
    try {
      const r = await createResetLink(m.id)
      if (r.ok) { setLink(r.url); dialog.current?.showModal() } else setLinkError(r)
    } catch {
      setLinkError({ ok: false, message: '링크를 만들지 못했습니다. 잠시 뒤 다시 눌러 주세요.' })
    }
    setMaking(false)
  }
  return (
    <li>
      <p className={s.grow}><b>{m.name}</b>{m.email}<small>{m.isSelf ? '관리자 (나)' : <>가입 <DateText value={m.createdAt} /></>}</small></p>
      {!m.isSelf && (
        <div className={s.acts}>
          <select className="input" aria-label={`${m.name} 역할`} value={picked} onChange={(e) => setPicked(e.target.value)}>
            {(['member', 'editor', 'admin'] as const).map((r) => <option key={r} value={r}>{ROLE[r]}</option>)}
          </select>
          <button type="button" className="btn line sm" aria-disabled={busy || picked === m.role || undefined} onClick={() => !busy && picked !== m.role && role.run(formOf({ userId: m.id, role: picked }))}>역할 저장</button>
        </div>
      )}
      <div className={s.acts} style={{ width: '100%' }}>
        <button type="button" className="txt" aria-disabled={busy || undefined} onClick={makeLink}>재설정 링크 만들기<span className="sr">: {m.name}</span></button>
        {!m.isSelf && (
          <>
            <ConfirmButton className="txt" busy={busy} text={`${m.name} 님은 다시 승인할 때까지 교인 글을 볼 수 없습니다. 되돌릴까요?`} confirmLabel="되돌리기" onConfirm={() => role.run(formOf({ userId: m.id, role: 'pending' }))}>승인 대기로 되돌리기<span className="sr">: {m.name}</span></ConfirmButton>
            <ConfirmButton busy={busy} text={DELETE_TEXT} confirmLabel="계정 삭제" onConfirm={() => del.run(formOf({ userId: m.id }))}>계정 삭제<span className="sr">: {m.name}</span></ConfirmButton>
          </>
        )}
      </div>
      <div className={s.status}><FormStatus result={linkError ?? del.result ?? role.result} /></div>
      <dialog ref={dialog} className="confirm" aria-label="비밀번호 재설정 링크" onClose={() => setLink(null)}>
        <p style={{ marginBottom: 14 }}>이 링크는 지금 한 번만 보입니다. 복사해서 {m.name} 님 본인에게 전해 주세요.</p>
        <p className={s.url}>{link}</p>
        <div className="acts">{link && <CopyButton text={link} label="링크 복사" className="btn" />}<button type="button" className="btn line" onClick={() => dialog.current?.close()}>닫기</button></div>
      </dialog>
    </li>
  )
}
