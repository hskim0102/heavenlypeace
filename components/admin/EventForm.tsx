'use client'

import Link from 'next/link'
import { useState } from 'react'
import { deleteEvent, saveEvent } from '@/actions/admin'
import { Field, TextField } from '@/components/form/Field'
import { FormStatus } from '@/components/form/FormStatus'
import { SubmitButton } from '@/components/form/SubmitButton'
import { useLeaveGuard } from '@/components/form/useLeaveGuard'
import { formOf, useSubmit } from '@/components/form/useSubmit'
import { ConfirmButton } from '@/components/ui/ConfirmButton'
import type { EventItem } from '@/lib/contracts'
import s from './admin.module.css'

export function DeleteEvent({ id, title }: { id: number; title: string }) {
  const { run, pending, result } = useSubmit(deleteEvent)
  return (
    <>
      <ConfirmButton busy={pending} text={`‘${title}’ 일정을 지울까요? 되돌릴 수 없습니다.`} confirmLabel="지우기" onConfirm={() => run(formOf({ id }))}>지우기<span className="sr">: {title}</span></ConfirmButton>
      <FormStatus result={result} />
    </>
  )
}

export function EventForm({ event, defaultDate, back }: { event?: EventItem; defaultDate?: string; back: string }) {
  const [dirty, setDirty] = useState(false)
  const [allDay, setAllDay] = useState(event?.allDay ?? false)
  const [open, setOpen] = useState(event?.visibility === 'public')
  const { result, pending, onSubmit, errors } = useSubmit(saveEvent, { onOk: () => setDirty(false) })
  useLeaveGuard(dirty)
  return (
    <>
      <form method="post" noValidate className="form" style={{ maxWidth: 704 }} onSubmit={onSubmit} onChange={() => setDirty(true)}>
        {event && <input type="hidden" name="id" value={event.id} />}
        <Field label="일정 이름" name="title" defaultValue={event?.title} error={errors.title} />
        <div className={s.pair}>
          <Field label="시작 날짜" name="startDate" type="date" defaultValue={event?.startDate ?? defaultDate} error={errors.startDate} />
          {!allDay && <Field label="시작 시간 (선택)" name="startTime" type="time" defaultValue={event?.startTime} error={errors.startTime} />}
        </div>
        <div className={s.pair}>
          <Field label="끝 날짜 (선택)" name="endDate" type="date" defaultValue={event && event.endDate !== event.startDate ? event.endDate : ''} error={errors.endDate} />
          {!allDay && <Field label="끝 시간 (선택)" name="endTime" type="time" defaultValue={event?.endTime} error={errors.endTime} />}
        </div>
        <label className="check"><input type="checkbox" name="allDay" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} />하루 종일</label>
        <Field label="장소 (선택)" name="place" defaultValue={event?.place} error={errors.place} />
        <TextField label="설명 (선택)" name="description" defaultValue={event?.description} error={errors.description} />
        <fieldset className="field">
          <legend>공개 범위</legend>
          <div className="choices">
            <label><input type="radio" name="visibility" value="member" checked={!open} onChange={() => setOpen(false)} /><span>교인만</span></label>
            <label><input type="radio" name="visibility" value="public" checked={open} onChange={() => setOpen(true)} /><span>누구나</span></label>
          </div>
          <p role="status" className="hint" style={{ margin: '8px 0 0' }}>{open && '교인이 아닌 사람도 이 일정을 볼 수 있습니다.'}</p>
          {errors.visibility && <p className="err">{errors.visibility}</p>}
        </fieldset>
        <FormStatus result={result} />
        <div className="acts wide"><SubmitButton pending={pending} label="저장" /><Link className="btn line" href={back}>취소</Link></div>
      </form>
      {event && <div style={{ marginTop: 40 }}><DeleteEvent id={event.id} title={event.title} /></div>}
    </>
  )
}
