'use client'

import { useEffect, useRef } from 'react'

const TEXT = '쓰던 내용이 저장되지 않았습니다. 나갈까요?'
const MARK = 'hpGuard'
const STORE = 'hp-guard'

type Nav = { currentEntry?: { key: string } | null; traverseTo: (key: string) => unknown }
const nav = () => (window as unknown as { navigation?: Nav }).navigation

function keys(): string[] {
  try { return JSON.parse(sessionStorage.getItem(STORE) ?? '[]') as string[] } catch { return [] }
}
/** 지금 방문 기록이 우리가 끼운 칸인지. 새로고침 요청이 history.state를 지우므로 칸 번호로도 본다. */
function onMark(): boolean {
  const key = nav()?.currentEntry?.key
  return !!(history.state as Record<string, unknown> | null)?.[MARK] || (!!key && keys().includes(key))
}
/** 같은 주소를 한 칸 더 끼운다. 뒤로 가기가 화면을 떠나지 않고 이 칸만 벗어나므로 그때 물을 수 있다. */
function putMark() {
  if (onMark()) return
  history.pushState({ ...(history.state as object | null), [MARK]: true }, '', location.href)
  const key = nav()?.currentEntry?.key
  if (!key) return
  try { sessionStorage.setItem(STORE, JSON.stringify([...keys(), key].slice(-50))) } catch { /* 저장소가 막히면 history.state만 쓴다 */ }
}

/**
 * 저장하지 않은 내용이 있을 때 창 닫기, 사이트 안 링크, 브라우저 뒤로 가기를 막고 한 번 묻는다.
 * 고친 것이 없을 때는 묻지 않으며, 끼워 둔 칸은 뒤로 한 번에 함께 지나간다. 한 화면에서 한 번만 쓴다.
 */
export function useLeaveGuard(dirty: boolean) {
  const changed = useRef(dirty)
  const leaving = useRef(false)
  const put = useRef<() => void>(() => {})

  useEffect(() => {
    const home = location.href
    let marked = false
    let markKey: string | undefined
    let timer = 0
    const note = () => { marked = onMark(); if (marked) markKey = nav()?.currentEntry?.key }
    const leave = () => {
      leaving.current = true
      // 뒤에 화면이 없으면 그대로 남는다. 그때는 다시 지킨다
      timer = window.setTimeout(() => { leaving.current = false; note() }, 1500)
      history.back()
    }
    const pop = (e: PopStateEvent) => {
      if (leaving.current) return
      const from = marked
      note()
      const here = location.href === home
      // 끼운 칸으로 돌아온 것: 화면은 그대로다
      if (marked && here) { if (changed.current) e.stopImmediatePropagation(); return }
      if (!from) return
      if (here) {
        e.stopImmediatePropagation()
        if (!changed.current || window.confirm(TEXT)) leave()
        else history.forward()
      } else if (changed.current && markKey && location.href.split('#')[0] !== home.split('#')[0] && !window.confirm(TEXT)) {
        // 방문 기록을 여러 칸 건너뛴 것
        e.stopImmediatePropagation()
        nav()?.traverseTo(markKey)
      }
    }
    note()
    put.current = () => { putMark(); note() }
    // Next.js보다 먼저 받아야 화면이 바뀌기 전에 물을 수 있다
    window.addEventListener('popstate', pop, true)
    return () => { window.removeEventListener('popstate', pop, true); window.clearTimeout(timer); leaving.current = false }
  }, [])

  useEffect(() => {
    changed.current = dirty
    if (!dirty) return
    put.current()
    const unload = (e: BeforeUnloadEvent) => { if (!leaving.current) e.preventDefault() }
    const click = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.('a[href]')
      if (!a || a.getAttribute('target') === '_blank' || a.getAttribute('href')?.startsWith('#') || e.ctrlKey || e.metaKey || e.shiftKey) return
      if (a.closest('[contenteditable]')) return
      if (!window.confirm(TEXT)) { e.preventDefault(); e.stopPropagation() }
    }
    window.addEventListener('beforeunload', unload)
    document.addEventListener('click', click, true)
    return () => { window.removeEventListener('beforeunload', unload); document.removeEventListener('click', click, true) }
  }, [dirty])
}
