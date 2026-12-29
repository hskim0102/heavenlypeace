'use client'

import { useCallback, useRef, useState } from 'react'
import { deleteComment, saveComment } from '@/actions/posts'
import { TextField } from '@/components/form/Field'
import { FormStatus } from '@/components/form/FormStatus'
import { SubmitButton } from '@/components/form/SubmitButton'
import { useLeaveGuard } from '@/components/form/useLeaveGuard'
import { formOf, useSubmit } from '@/components/form/useSubmit'
import { ConfirmButton } from '@/components/ui/ConfirmButton'
import { DateText } from '@/components/ui/DateText'
import { LIMITS, type Comment } from '@/lib/contracts'
import s from './board.module.css'

export function Comments({ postId, comments, canComment }: { postId: number; comments: Comment[]; canComment: boolean }) {
  // 새 댓글과 고치는 댓글 가운데 하나라도 쓰던 것이 있으면 나갈 때 묻는다
  const [open, setOpen] = useState<string[]>([])
  const onDirty = useCallback((key: string, dirty: boolean) => setOpen((all) => (all.includes(key) === dirty ? all : dirty ? [...all, key] : all.filter((k) => k !== key))), [])
  useLeaveGuard(open.length > 0)
  return (
    <section className={s.cm} aria-labelledby="h-cm">
      <h2 className="h2" id="h-cm">댓글 {comments.length}</h2>
      {comments.length ? <ul>{comments.map((c) => <Item key={c.id} postId={postId} comment={c} onDirty={onDirty} />)}</ul> : <p>아직 댓글이 없습니다.</p>}
      {canComment && <CommentForm postId={postId} onDirty={onDirty} />}
    </section>
  )
}

type OnDirty = (key: string, dirty: boolean) => void

function Item({ postId, comment: c, onDirty }: { postId: number; comment: Comment; onDirty: OnDirty }) {
  const [edit, setEdit] = useState(false)
  const del = useSubmit(deleteComment)
  const editBtn = useRef<HTMLButtonElement>(null)
  const close = () => { setEdit(false); onDirty(String(c.id), false); requestAnimationFrame(() => editBtn.current?.focus()) }
  return (
    <li>
      <div className={s.cmhead}>
        <b>{c.authorName}</b>
        <DateText value={c.createdAt} />
        {c.editedAt && <span>고침</span>}
        {!edit && (c.canEdit || c.canDelete) && (
          <span className={s.cmacts}>
            {c.canEdit && <button type="button" className="txt" ref={editBtn} onClick={() => setEdit(true)}>고치기</button>}
            {c.canDelete && <ConfirmButton busy={del.pending} text="이 댓글을 지울까요? 되돌릴 수 없습니다." confirmLabel="지우기" onConfirm={() => del.run(formOf({ id: c.id }))}>지우기</ConfirmButton>}
          </span>
        )}
      </div>
      {edit ? <CommentForm postId={postId} comment={c} onDone={close} onDirty={onDirty} /> : <p className={s.cmtext}>{c.text}</p>}
      <FormStatus result={del.result} />
    </li>
  )
}

function CommentForm({ postId, comment, onDone, onDirty }: { postId: number; comment?: Comment; onDone?: () => void; onDirty: OnDirty }) {
  const form = useRef<HTMLFormElement>(null)
  const key = comment ? String(comment.id) : 'new'
  const { result, pending, onSubmit, errors } = useSubmit(saveComment, { onOk: () => { form.current?.reset(); onDirty(key, false); onDone?.() } })
  return (
    <form ref={form} method="post" noValidate onSubmit={onSubmit} className={comment ? `${s.cmform} ${s.edit}` : s.cmform}>
      <input type="hidden" name="postId" value={postId} />
      {comment && <input type="hidden" name="id" value={comment.id} />}
      <TextField label={comment ? '댓글 고치기' : '댓글 쓰기'} name="text" defaultValue={comment?.text} maxLength={LIMITS.commentMax} error={errors.text} autoFocus={!!comment}
        onChange={(e) => onDirty(key, e.target.value.trim() !== (comment?.text ?? ''))} />
      <FormStatus result={result} />
      <div className="acts end">
        {comment && <button type="button" className="btn line sm" onClick={onDone}>취소</button>}
        <SubmitButton pending={pending} label={comment ? '저장' : '댓글 올리기'} pendingLabel={comment ? '저장하는 중' : '올리는 중'} className={comment ? 'btn sm' : 'btn'} />
      </div>
    </form>
  )
}
