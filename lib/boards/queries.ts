import 'server-only'
import { cache } from 'react'
import type { Access, BoardPage, NanumData, PostDetail, PostFormData } from '@/lib/contracts'
import { read } from '@/lib/session/current'
import * as board from './service'

const boardPage = cache((slug: string, page?: string, prefix?: string, q?: string, year?: string) =>
  read((ctx) => board.getBoardPage(ctx, slug, { page, prefix, q, year })))
export const getBoardPage = (slug: string, q: { page?: string; prefix?: string; q?: string; year?: string }): Promise<Access<BoardPage>> =>
  boardPage(slug, one(q.page), one(q.prefix), one(q.q), one(q.year))
/** 같은 이름이 주소에 여러 번 나오면 배열이 온다. 첫 값만 쓴다. */
const one = (value: string | string[] | undefined): string | undefined => (Array.isArray(value) ? value[0] : value)

export const getPost = cache((slug: string, id: string): Promise<Access<PostDetail>> => read((ctx) => board.getPost(ctx, slug, id)))
export const getNewPostForm = cache((slug: string): Promise<Access<PostFormData>> => read((ctx) => board.getNewPostForm(ctx, slug)))
export const getEditPostForm = cache((slug: string, id: string): Promise<Access<PostFormData>> =>
  read((ctx) => board.getEditPostForm(ctx, slug, id)))
export const getNanum = cache((): Promise<Access<NanumData>> => read(board.getNanum))
