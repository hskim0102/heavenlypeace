'use client'

import { useRef, useState } from 'react'
import type { Photo } from '@/lib/contracts'
import { SafeImage } from './SafeImage'
import s from './board.module.css'

export function PhotoGallery({ photos }: { photos: Photo[] }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [at, setAt] = useState(0)
  const [open, setOpen] = useState(false)
  const photo = photos[at] ?? photos[0]
  if (!photo) return null
  const go = (n: number) => setAt((i) => Math.max(0, Math.min(photos.length - 1, i + n)))
  return (
    <>
      <div className={s.photos}>
        {photos.map((p, i) => (
          <button key={p.id} type="button" onClick={() => { setAt(i); setOpen(true); ref.current?.showModal() }}>
            <SafeImage image={p.full} lazy={i > 0} /><span className="sr">, 크게 보기</span>
          </button>
        ))}
      </div>
      <dialog ref={ref} className={s.lightbox} aria-label="사진 크게 보기" onClose={() => setOpen(false)} onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') go(-1)
        if (e.key === 'ArrowRight') go(1)
      }}>
        <div className={s.row}><span role="status">{at + 1} / {photos.length}</span><button type="button" autoFocus onClick={() => ref.current?.close()}>닫기</button></div>
        <figure>{open && <SafeImage key={photo.id} image={photo.full} />}</figure>
        <div className={s.row}>
          <button type="button" aria-disabled={at === 0 || undefined} onClick={() => go(-1)}>이전</button>
          <button type="button" aria-disabled={at === photos.length - 1 || undefined} onClick={() => go(1)}>다음</button>
        </div>
      </dialog>
    </>
  )
}
