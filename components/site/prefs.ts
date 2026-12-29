'use client'

import { useSyncExternalStore } from 'react'

const listeners = new Set<() => void>()

/** 이 브라우저에만 남는 보기 설정. <html data-…>에 적고, app/layout.tsx가 첫 그리기 전에 되살린다. */
export function usePref(key: 'read', fallback: string) {
  return useSyncExternalStore(
    (f) => { listeners.add(f); return () => listeners.delete(f) },
    () => document.documentElement.dataset[key] ?? fallback,
    () => fallback,
  )
}

export function setPref(key: 'read', value: string | null) {
  if (value === null) delete document.documentElement.dataset[key]
  else document.documentElement.dataset[key] = value
  try {
    if (value === null) localStorage.removeItem(`hp-${key}`)
    else localStorage.setItem(`hp-${key}`, value)
  } catch { /* 저장하지 못해도 이번 화면에는 적용된다 */ }
  listeners.forEach((f) => f())
}
