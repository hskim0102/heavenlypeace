'use client'

import { setPref, usePref } from '@/components/site/prefs'
import s from './board.module.css'

const SIZES = [{ v: '1', name: '보통' }, { v: '2', name: '크게' }, { v: '3', name: '아주 크게' }]

export function TextSize() {
  const size = usePref('read', '1')
  return (
    <fieldset className={s.size}>
      <legend className="sr">본문 글자 크기</legend>
      {SIZES.map(({ v, name }) => (
        <label key={v}><input type="radio" name="read-size" value={v} checked={size === v} onChange={() => setPref('read', v === '1' ? null : v)} /><span>가<span className="sr"> {name}</span></span></label>
      ))}
    </fieldset>
  )
}
