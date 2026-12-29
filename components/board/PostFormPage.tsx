import { PageTop } from '@/components/site/PageTop'
import type { PostFormData } from '@/lib/contracts'
import { PostForm } from './PostForm'

export function PostFormPage({ data }: { data: PostFormData }) {
  return (
    <>
      <PageTop title={`${data.board.name} ${data.mode === 'edit' ? '글 고치기' : '글쓰기'}`} narrow />
      <div className="wrap pad"><PostForm key={data.submissionKey} data={data} /></div>
    </>
  )
}
