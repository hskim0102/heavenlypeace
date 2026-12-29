'use client'

import Link from 'next/link'
import { useState } from 'react'
import { savePost } from '@/actions/posts'
import { Field, SelectField, useField } from '@/components/form/Field'
import { FormStatus } from '@/components/form/FormStatus'
import { RichEditor } from '@/components/form/RichEditor'
import { SubmitButton } from '@/components/form/SubmitButton'
import { UPLOAD_BLOCK, Uploader, type UploadState } from '@/components/form/Uploader'
import { useLeaveGuard } from '@/components/form/useLeaveGuard'
import { useSubmit } from '@/components/form/useSubmit'
import ed from '@/components/form/editor.module.css'
import { LIMITS, type PostFormData } from '@/lib/contracts'
import s from './board.module.css'

export function PostForm({ data }: { data: PostFormData }) {
  const { board, initial, mode } = data
  const album = board.layout === 'album'
  const yearly = board.layout === 'yearly'
  const [dirty, setDirty] = useState(false)
  const [upload, setUpload] = useState<UploadState>('ready')
  const [wait, setWait] = useState(false)
  const { result, pending, onSubmit, errors } = useSubmit(savePost, { onOk: () => setDirty(false) })
  const title = useField('title', undefined, errors.title)
  useLeaveGuard(dirty)
  const touch = () => setDirty(true)
  const back = mode === 'edit' && initial.id ? `${board.href}/${initial.id}` : board.href

  const files = (
    <Uploader name="files" imageOnly={album} initial={initial.files} label={album ? '사진' : '첨부 파일'} button={album ? '사진 고르기' : '파일 고르기'} error={errors.files}
      hint={album ? 'JPG, PNG, WebP 사진을 한 장에 20MB까지 올릴 수 있습니다. 원본은 따로 보관해 주세요.' : '사진, PDF, 한글, 오피스 문서를 하나에 20MB까지 올릴 수 있습니다. 사진은 본문 아래에 보입니다.'}
      onDirty={touch} onState={setUpload} />
  )
  return (
    <form method="post" noValidate className={`form narrow ${s.post}`} onChange={touch} onSubmit={(e) => {
      if (upload !== 'ready') { e.preventDefault(); setWait(true); return }
      setWait(false)
      onSubmit(e)
    }}>
      <input type="hidden" name="mode" value={mode} />
      <input type="hidden" name="slug" value={board.slug} />
      <input type="hidden" name="submissionKey" value={data.submissionKey} />
      {initial.id && <input type="hidden" name="id" value={initial.id} />}

      {yearly && <p className="notebox">이 글은 교인 모두가 볼 수 있습니다.{mode === 'create' && !data.hasTemplate && initial.year && ` ${initial.year}년 서식이 아직 없습니다. 서식 없이 바로 쓰실 수 있습니다.`}</p>}
      {album && <p className="notebox">얼굴이 나온 사진은 당사자에게, 어린이 사진은 보호자에게 동의를 받은 뒤 올려 주세요.</p>}

      {yearly && (
        <SelectField label="연도" name="year" defaultValue={initial.year} error={errors.year}>
          {data.years.map((y) => <option key={y} value={y}>{y}년</option>)}
        </SelectField>
      )}
      {board.prefixes.length > 0 && (
        <fieldset className="field">
          <legend>말머리</legend>
          <div className="choices">
            {['', ...board.prefixes].map((p) => <label key={p}><input type="radio" name="prefix" value={p} defaultChecked={(initial.prefix ?? '') === p} /><span>{p || '말머리 없음'}</span></label>)}
          </div>
          {errors.prefix && <p className="err">{errors.prefix}</p>}
        </fieldset>
      )}

      <div className="field">
        <label htmlFor={title.id}>제목</label>
        <input className={ed.titlein} {...title.aria} defaultValue={initial.title} maxLength={LIMITS.titleMax} autoComplete="off" onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault() }} />
        {errors.title && <p className="err" id={title.errId}>{errors.title}</p>}
      </div>

      {album && files}
      <RichEditor name="bodyHtml" label="내용" defaultHtml={initial.bodyHtml} error={errors.bodyHtml} minHeight={album ? 200 : undefined} onDirty={touch} />
      <Field label="유튜브 주소 (선택)" name="youtubeUrl" type="url" inputMode="url" defaultValue={initial.youtubeUrl} error={errors.youtubeUrl}
        hint="유튜브에 ‘일부 공개’로 올린 영상은 주소를 아는 사람이면 누구나 볼 수 있습니다. 어린이가 나온 영상은 특히 주의해 주세요." />
      {!album && files}
      {data.canPin && <label className="check"><input type="checkbox" name="isPinned" defaultChecked={initial.isPinned} />목록 맨 위에 고정하기</label>}

      <FormStatus result={result} />
      <p role="alert" className={wait && upload !== 'ready' ? 'notebox bad' : 'status'}>{wait && UPLOAD_BLOCK[upload]}</p>
      <div className="acts end wide">
        <SubmitButton pending={pending} label={mode === 'edit' ? '저장' : '올리기'} pendingLabel={mode === 'edit' ? '저장하는 중' : '올리는 중'} />
        <Link className="btn line" href={back}>취소</Link>
      </div>
    </form>
  )
}
