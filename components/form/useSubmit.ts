'use client'

import { useRouter } from 'next/navigation'
import { useRef, useState, type FormEvent } from 'react'
import type { FormAction, FormResult } from '@/lib/contracts'

/**
 * 서버 액션을 부르고 결과를 화면에 돌려준다.
 * form의 action 속성을 쓰지 않는 까닭: React가 action이 끝나면 입력칸을 비워 쓰던 내용이 사라진다.
 */
export function useSubmit(action: FormAction, options: { onOk?: (r: FormResult) => void; before?: (f: FormData) => void; stay?: boolean } = {}) {
  const router = useRouter()
  const [result, setResult] = useState<FormResult | null>(null)
  const [pending, setPending] = useState(false)
  const busy = useRef(false)

  async function run(data: FormData, form?: HTMLFormElement) {
    if (busy.current) return
    busy.current = true
    setPending(true)
    let r: FormResult
    let keep = false
    try {
      options.before?.(data)
      r = await action(null, data)
    } catch {
      r = { ok: false, message: '저장하지 못했습니다. 쓰신 내용은 그대로 있습니다. 잠시 뒤 다시 눌러 주세요.' }
    }
    setResult(r)
    if (r.ok) {
      options.onOk?.(r)
      if (r.redirectTo && !options.stay) { keep = true; router.push(r.redirectTo) }
      router.refresh()
    } else if (form && r.fieldErrors) {
      const names = Object.keys(r.fieldErrors)
      requestAnimationFrame(() => {
        const el = [...form.querySelectorAll<HTMLElement>('[name],[data-name]')]
          .find((e) => names.includes(e.getAttribute('data-name') ?? e.getAttribute('name') ?? '') && e.getAttribute('type') !== 'hidden')
        el?.focus()
      })
    }
    // 이동하는 동안에는 버튼을 잠근 채로 둔다
    if (keep) setTimeout(() => { busy.current = false; setPending(false) }, 4000)
    else { busy.current = false; setPending(false) }
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    void run(new FormData(e.currentTarget), e.currentTarget)
  }

  return { result, pending, run, onSubmit, errors: result?.fieldErrors ?? {} }
}

export function formOf(values: Record<string, string | number>) {
  const f = new FormData()
  for (const [k, v] of Object.entries(values)) f.set(k, String(v))
  return f
}
