'use client'

import Link from 'next/link'
import { useState } from 'react'
import { saveBoard } from '@/actions/admin'
import { Field } from '@/components/form/Field'
import { FormStatus } from '@/components/form/FormStatus'
import { RichEditor } from '@/components/form/RichEditor'
import { SubmitButton } from '@/components/form/SubmitButton'
import { useLeaveGuard } from '@/components/form/useLeaveGuard'
import { useSubmit } from '@/components/form/useSubmit'
import type { AdminBoard } from '@/lib/contracts'
import { READ, WRITE } from './labels'

export function BoardForm({ board }: { board: AdminBoard }) {
  const [dirty, setDirty] = useState(false)
  const { result, pending, onSubmit, errors } = useSubmit(saveBoard, { onOk: () => setDirty(false) })
  useLeaveGuard(dirty)
  const touch = () => setDirty(true)
  return (
    <form method="post" noValidate className="form" style={{ maxWidth: 704 }} onSubmit={onSubmit} onChange={touch}>
      <input type="hidden" name="slug" value={board.slug} />
      <Field label="이름" name="name" defaultValue={board.name} error={errors.name} />
      <RichEditor name="introHtml" label="소개글" defaultHtml={board.introHtml} error={errors.introHtml} minHeight={200} onDirty={touch} />
      {board.layout === 'yearly' && (
        <>
          <Field label="서식 연도" name="templateYear" type="number" inputMode="numeric" defaultValue={board.templateYear} hint="글쓰기를 누르면 이 연도가 골라지고 아래 서식이 본문에 채워집니다." error={errors.templateYear} />
          <RichEditor name="templateHtml" label="서식" defaultHtml={board.templateHtml} error={errors.templateHtml} minHeight={280} onDirty={touch} />
        </>
      )}
      <p><span className="label" style={{ marginBottom: 0 }}>읽기와 쓰기</span>읽기는 {READ[board.read]}, 쓰기는 {WRITE[board.write]}입니다. 이 화면에서는 바꿀 수 없습니다.</p>
      <FormStatus result={result} />
      <div className="acts wide"><SubmitButton pending={pending} label="저장" /><Link className="btn line" href={`/board/${board.slug}`}>게시판 보기</Link></div>
    </form>
  )
}
