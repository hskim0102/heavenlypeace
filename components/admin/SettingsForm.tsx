'use client'

import Link from 'next/link'
import { useRef, useState, type ReactNode } from 'react'
import { saveSettings } from '@/actions/admin'
import { Field, SelectField, TextField } from '@/components/form/Field'
import { FormStatus } from '@/components/form/FormStatus'
import { RichEditor } from '@/components/form/RichEditor'
import { SubmitButton } from '@/components/form/SubmitButton'
import { UPLOAD_BLOCK, Uploader, type UploadState } from '@/components/form/Uploader'
import { useLeaveGuard } from '@/components/form/useLeaveGuard'
import { useSubmit } from '@/components/form/useSubmit'
import { DAYS } from '@/components/ui/date'
import type { AdminSettings, Weekday, Worship } from '@/lib/contracts'
import s from './admin.module.css'

function Group({ title, empty, note, children }: { title: string; empty: boolean; note?: string; children: ReactNode }) {
  return (
    <section className={s.set} aria-label={title}>
      <div><h2 className="h2">{title}</h2>{empty && <p>아직 입력하지 않았습니다.</p>}{note && <p>{note}</p>}</div>
      <div className="form">{children}</div>
    </section>
  )
}

export function SettingsForm({ data }: { data: AdminSettings }) {
  const { hero, contact, about } = data
  const [dirty, setDirty] = useState(false)
  const [busy, setBusy] = useState<{ logo: UploadState; photos: UploadState }>({ logo: 'ready', photos: 'ready' })
  const [wait, setWait] = useState(false)
  const { result, pending, onSubmit, errors } = useSubmit(saveSettings, { onOk: () => setDirty(false) })
  useLeaveGuard(dirty)
  const touch = () => { setDirty(true) }
  const states = [busy.logo, busy.photos]
  const upload: UploadState = states.includes('busy') ? 'busy' : states.includes('failed') ? 'failed' : 'ready'
  return (
    <form method="post" noValidate onChange={touch} onSubmit={(e) => {
      if (upload !== 'ready') { e.preventDefault(); setWait(true); return }
      setWait(false)
      onSubmit(e)
    }}>
      <Group title="첫 화면 문장" empty={!hero.line1 && !hero.verse} note="한 줄에 열 글자 안쪽이면 가장 크게 보입니다.">
        <Field label="큰 문장 첫 줄" name="heroLine1" defaultValue={hero.line1} error={errors.heroLine1} />
        <Field label="큰 문장 둘째 줄" name="heroLine2" defaultValue={hero.line2} error={errors.heroLine2} />
        <TextField label="짧은 소개" name="heroIntro" defaultValue={hero.intro} error={errors.heroIntro} />
        <TextField label="화면 끝의 말씀" name="verse" defaultValue={hero.verse} hint="성경 원문과 대조한 뒤 저장해 주세요." error={errors.verse} />
        <Field label="말씀의 출처" name="verseRef" defaultValue={hero.verseRef} error={errors.verseRef} />
      </Group>
      <Group title="예배" empty={!data.worship.length} note="대표 예배가 첫 화면 맨 위에 보입니다. 요일을 고르면 가장 가까운 날짜가 함께 보입니다.">
        <WorshipFields initial={data.worship} errors={errors} onDirty={touch} />
      </Group>
      <Group title="오시는 길과 연락처" empty={!Object.values(contact).some(Boolean)}>
        <Field label="주소" name="address" defaultValue={contact.address} error={errors.address} />
        <Field label="지도 주소" name="mapUrl" type="url" inputMode="url" defaultValue={contact.mapUrl} hint="지도 서비스에서 복사한 공유 주소를 넣어 주세요." error={errors.mapUrl} />
        <Field label="전화번호" name="phone" type="tel" defaultValue={contact.phone} error={errors.phone} />
        <Field label="이메일" name="email" type="email" defaultValue={contact.email} error={errors.email} />
      </Group>
      <Group title="교회 소개" empty={!about.introHtml && !about.pastorGreetingHtml}>
        <RichEditor name="introHtml" label="소개글" defaultHtml={about.introHtml} minHeight={200} error={errors.introHtml} onDirty={touch} />
        <Field label="담임목사 이름" name="pastorName" defaultValue={about.pastorName} error={errors.pastorName} />
        <RichEditor name="pastorGreetingHtml" label="담임목사 인사말" defaultHtml={about.pastorGreetingHtml} minHeight={200} error={errors.pastorGreetingHtml} onDirty={touch} />
      </Group>
      <Group title="처음 오신 분 안내" empty={!data.welcomeHtml}>
        <RichEditor name="welcomeHtml" label="안내글" defaultHtml={data.welcomeHtml} minHeight={200} error={errors.welcomeHtml} onDirty={touch} />
      </Group>
      <Group title="로고와 사진" empty={!data.logo && !data.photos.length} note="사진은 교회 소개 화면에 보입니다.">
        <Uploader name="logo" label="로고" button="로고 고르기" imageOnly single initial={data.logo ? [data.logo] : []} error={errors.logo} onDirty={touch} onState={(b) => setBusy((v) => ({ ...v, logo: b }))} />
        <Uploader name="photos" label="교회 사진" button="사진 고르기" imageOnly initial={data.photos} error={errors.photos} onDirty={touch} onState={(b) => setBusy((v) => ({ ...v, photos: b }))} />
      </Group>
      <Group title="개인정보" empty={!data.privacyHtml && !data.consentText} note="교회가 확인한 문구를 넣어 주세요. 비어 있으면 준비 중으로 보입니다.">
        <TextField label="가입 화면의 동의 안내 문구" name="consentText" defaultValue={data.consentText} error={errors.consentText} />
        <RichEditor name="privacyHtml" label="개인정보 처리방침" defaultHtml={data.privacyHtml} minHeight={280} error={errors.privacyHtml} onDirty={touch} />
      </Group>
      <div className={s.sticky}>
        <p role="status">{dirty ? '저장하지 않은 내용이 있습니다.' : ''}</p>
        <Link className="txt" href="/">공개 화면 보기</Link>
        <SubmitButton pending={pending} label="저장" />
        <div style={{ width: '100%' }} className={s.status}><FormStatus result={result} />{wait && upload !== 'ready' && <p role="alert" className="notebox bad">{UPLOAD_BLOCK[upload]}</p>}</div>
      </div>
    </form>
  )
}

type Row = Worship & { key: number }

function WorshipFields({ initial, errors, onDirty }: { initial: Worship[]; errors: Record<string, string>; onDirty: () => void }) {
  const next = useRef(initial.length)
  const [rows, setRows] = useState<Row[]>(() => initial.map((w, key) => ({ ...w, key })))
  const set = (key: number, p: Partial<Worship>) => { setRows((all) => all.map((r) => (r.key === key ? { ...r, ...p } : p.isPrimary ? { ...r, isPrimary: false } : r))); onDirty() }
  return (
    <div>
      <input type="hidden" name="worship" value={JSON.stringify(rows.map(({ name, time, place, isPrimary, weekday }) => ({ name, time, place, isPrimary, weekday })))} />
      {rows.map((r, i) => (
        <fieldset key={r.key} className={s.worship}>
          <legend>예배 {i + 1}</legend>
          <Field label="이름" name={`worship.${i}.name`} value={r.name} onChange={(e) => set(r.key, { name: e.target.value })} error={errors[`worship.${i}.name`]} />
          <div className={s.pair}>
            <SelectField label="요일" name={`worship.${i}.weekday`} value={r.weekday ?? ''} onChange={(e) => set(r.key, { weekday: e.target.value === '' ? undefined : Number(e.target.value) as Weekday })} error={errors[`worship.${i}.weekday`]}>
              <option value="">고르지 않음</option>
              {DAYS.map((d, n) => <option key={d} value={n}>{d}요일</option>)}
            </SelectField>
            <Field label="시간" name={`worship.${i}.time`} value={r.time} onChange={(e) => set(r.key, { time: e.target.value })} error={errors[`worship.${i}.time`]} />
          </div>
          <Field label="장소" name={`worship.${i}.place`} value={r.place} onChange={(e) => set(r.key, { place: e.target.value })} error={errors[`worship.${i}.place`]} />
          <div className="acts">
            <label className="check"><input type="radio" name="worshipPrimary" checked={r.isPrimary} onChange={() => set(r.key, { isPrimary: true })} />대표 예배</label>
            <button type="button" className="txt del" onClick={() => {
              setRows((all) => { const left = all.filter((x) => x.key !== r.key); return r.isPrimary ? left.map((x, n) => ({ ...x, isPrimary: n === 0 })) : left })
              onDirty()
            }}>빼기<span className="sr">: 예배 {i + 1}</span></button>
          </div>
        </fieldset>
      ))}
      {errors.worship && <p className="err">{errors.worship}</p>}
      <button type="button" className="btn line sm" onClick={() => { setRows((all) => [...all, { name: '', time: '', place: '', isPrimary: !all.length, key: next.current++ }]); onDirty() }}>예배 더하기</button>
    </div>
  )
}
