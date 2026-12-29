'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { fileSize } from '@/components/ui/date'
import { Icon } from '@/components/ui/Icon'
import { uploadFile } from '@/lib/client/upload'
import { ACCEPT_ALL, ACCEPT_IMAGE, LIMITS, type UploadedFile } from '@/lib/contracts'
import s from './editor.module.css'

type Entry = { key: string; name: string; size: number; file?: File; percent: number; error?: string; again?: boolean; done?: UploadedFile; alt: string }
type Props = {
  name: string; label: string; button: string; initial: UploadedFile[]; hint?: string; error?: string
  imageOnly?: boolean; single?: boolean; max?: number
  onDirty?: () => void; onState?: (state: UploadState) => void
}

/** busy: 올리는 중, failed: 올리지 못한 파일이 남아 있음 */
export type UploadState = 'ready' | 'busy' | 'failed'
export const UPLOAD_BLOCK: Record<UploadState, string> = {
  ready: '',
  busy: '파일을 올리는 중입니다. 다 올라간 뒤 다시 눌러 주세요.',
  failed: '올리지 못한 파일이 있습니다. 빼거나 다시 올려 주세요.',
}
const PARALLEL = 3

/** 고르면 바로 올리고, 저장할 때는 번호와 설명만 보낸다. single이면 번호 하나만 보낸다. */
export function Uploader({ name, label, button, initial, hint, error, imageOnly, single, max = LIMITS.filesPerPost, onDirty, onState }: Props) {
  const id = useId()
  const [items, setItems] = useState<Entry[]>(() => initial.map((f) => ({ key: f.id, name: f.name, size: f.size, percent: 100, done: f, alt: f.kind === 'image' ? f.alt : '' })))
  const [note, setNote] = useState('')
  const queue = useRef<Entry[]>([])
  const running = useRef(new Map<string, AbortController>())
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const map = running.current
    return () => { map.forEach((c) => c.abort()) }
  }, [])

  const busy = items.some((i) => !i.done && !i.error)
  const state: UploadState = busy ? 'busy' : items.some((i) => i.error) ? 'failed' : 'ready'
  useEffect(() => { onState?.(state) }, [state]) // eslint-disable-line react-hooks/exhaustive-deps

  const patch = (key: string, p: Partial<Entry>) => setItems((all) => all.map((i) => (i.key === key ? { ...i, ...p } : i)))

  function pump() {
    while (running.current.size < PARALLEL && queue.current.length) {
      const e = queue.current.shift()
      if (!e?.file) continue
      const ctl = new AbortController()
      running.current.set(e.key, ctl)
      uploadFile(e.file, { imageOnly, signal: ctl.signal, onProgress: (percent) => patch(e.key, { percent }) })
        .then((r) => patch(e.key, r.ok ? { done: r.file, percent: 100 } : { error: r.error.message, again: !['type', 'video', 'heic', 'size'].includes(r.error.code) }))
        .catch(() => patch(e.key, { error: `"${e.name}" 파일을 올리지 못했습니다. 다시 시도해 주세요.`, again: true }))
        .finally(() => { running.current.delete(e.key); pump() })
    }
  }
  function add(files: FileList | null) {
    if (!files?.length) return
    const room = single ? 1 : max - items.length
    const picked = [...files].slice(0, Math.max(0, room))
    setNote(picked.length < files.length ? `한 번에 ${single ? 1 : max}개까지 올릴 수 있습니다.` : '')
    const next = picked.map((file) => ({ key: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`, name: file.name, size: file.size, file, percent: 0, alt: '' }))
    if (single) running.current.forEach((c) => c.abort())
    setItems((all) => (single ? next : [...all, ...next]))
    queue.current.push(...next)
    onDirty?.()
    pump()
  }
  function remove(key: string) {
    running.current.get(key)?.abort()
    queue.current = queue.current.filter((q) => q.key !== key)
    setItems((all) => all.filter((i) => i.key !== key))
    onDirty?.()
    input.current?.focus()
  }

  const ready = items.flatMap((i) => (i.done ? [{ id: i.done.id, alt: i.alt }] : []))
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {hint && <p className="hint" id={`${id}h`}>{hint}</p>}
      <input type="hidden" name={name} value={single ? ready[0]?.id ?? '' : JSON.stringify(ready)} />
      <span className={s.pick}>
        <span className="btn line sm" aria-hidden="true">{button}</span>
        <input ref={input} id={id} data-name={name} type="file" multiple={!single} accept={imageOnly ? ACCEPT_IMAGE : ACCEPT_ALL}
          aria-invalid={error ? true : undefined} aria-describedby={[hint && `${id}h`, error && `${id}e`].filter(Boolean).join(' ') || undefined}
          onChange={(e) => { add(e.target.files); e.target.value = '' }} />
      </span>
      <p role="status" className="hint" style={{ margin: 0 }}>{note || (busy ? '파일을 올리는 중입니다.' : '')}</p>
      {items.length > 0 && (
        <ul className={s.files}>
          {items.map((i, n) => (
            <li key={i.key}>
              {/* eslint-disable-next-line @next/next/no-img-element -- 권한을 확인하는 주소 */}
              {i.done?.kind === 'image' ? <img src={i.done.photo.thumb.src} alt="" /> : <Icon name="clip" className={s.clip} />}
              <span className={s.name}>{i.name}<small>{fileSize(i.size)}{!i.done && !i.error && `, ${Math.round(i.percent)}%`}</small></span>
              <button type="button" className="txt" onClick={() => remove(i.key)}>빼기<span className="sr">: {i.name}</span></button>
              {!i.done && !i.error && <progress className={s.wide} max={100} value={i.percent} aria-label={`${i.name} 올리는 중`} />}
              {i.error && (
                <p className={`${s.wide} err`} role="alert" style={{ margin: 0 }}>{i.error}{' '}
                  {i.file && i.again && <button type="button" className="txt" onClick={() => { patch(i.key, { error: undefined, percent: 0 }); queue.current.push(i); pump() }}>다시 시도</button>}
                </p>
              )}
              {i.done?.kind === 'image' && !single && (
                <div className={`${s.wide} field`}>
                  <input className="input" aria-label={`사진 ${n + 1} 설명 (선택)`} placeholder="사진 설명 (선택)" maxLength={LIMITS.altMax} value={i.alt} onChange={(e) => { patch(i.key, { alt: e.target.value }); onDirty?.() }} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {error && <p className="err" id={`${id}e`}>{error}</p>}
    </div>
  )
}
