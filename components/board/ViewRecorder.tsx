'use client'

import { useEffect } from 'react'
import { recordView } from '@/actions/posts'

export function ViewRecorder({ id }: { id: number }) {
  useEffect(() => {
    try {
      const key = 'hp-seen'
      const seen: number[] = JSON.parse(sessionStorage.getItem(key) ?? '[]')
      if (seen.includes(id)) return
      sessionStorage.setItem(key, JSON.stringify([...seen, id].slice(-500)))
    } catch { /* 저장소를 못 쓰면 매번 센다 */ }
    recordView(id).catch(() => {})
  }, [id])
  return null
}
