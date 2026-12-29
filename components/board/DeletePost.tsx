'use client'

import { deletePost } from '@/actions/posts'
import { FormStatus } from '@/components/form/FormStatus'
import { formOf, useSubmit } from '@/components/form/useSubmit'
import { ConfirmButton } from '@/components/ui/ConfirmButton'

export function DeletePost({ id }: { id: number }) {
  const { run, pending, result } = useSubmit(deletePost)
  return (
    <>
      <ConfirmButton busy={pending} text="이 글을 지울까요? 댓글과 첨부 파일도 함께 지워지며 되돌릴 수 없습니다." confirmLabel="지우기" onConfirm={() => run(formOf({ id }))}>지우기</ConfirmButton>
      <FormStatus result={result} />
    </>
  )
}
