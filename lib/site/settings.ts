import { asc, isNotNull } from 'drizzle-orm'
import { z } from 'zod'
import type { Db } from '@/lib/db/client'
import { attachments, siteSettings } from '@/lib/db/schema'

const str = z.string().catch('')
const worshipItem = z.object({ name: z.string(), time: z.string(), place: z.string(), isPrimary: z.boolean(),
  weekday: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5), z.literal(6)]).optional().catch(undefined),
})

/** 저장된 값이 없거나 깨졌으면 빈 값으로 읽는다. */
const shape = {
  hero: z.object({ line1: str, line2: str, intro: str, verse: str, verseRef: str }),
  worship: z.object({ items: z.array(worshipItem).catch([]) }),
  contact: z.object({ address: str, phone: str, email: str, mapUrl: str }),
  about: z.object({ introHtml: str, pastorName: str, pastorGreetingHtml: str }),
  welcome: z.object({ html: str }),
  privacy: z.object({ html: str, consentText: str, updatedAt: str }),
}
/** 한 번도 저장한 적이 없을 때 쓰는 시안 문구(결정 3장). 관리자가 저장하면 지운 칸도 그대로 빈 값이 된다. */
const DEFAULT_HERO = {
  line1: '하늘의 평화를', line2: '땅에서 연습합니다',
  intro: '몸과 공부, 생태와 사회, 육아로\n평화를 배우는 하늘평화교회입니다.',
  verse: '땅에서는 하나님이 기뻐하신\n사람들 중에 평화로다', verseRef: '누가복음 2장 14절, 개역개정',
}
export type Settings = { [K in keyof typeof shape]: z.infer<(typeof shape)[K]> }
export type SettingKey = keyof Settings

const parse = <K extends SettingKey>(key: K, value: unknown): Settings[K] => {
  const schema = shape[key] as unknown as z.ZodType<Settings[K]>
  const result = schema.safeParse(value ?? {})
  return result.success ? result.data : schema.parse({})
}

export async function readSettings(db: Db): Promise<Settings> {
  const rows = new Map((await db.select().from(siteSettings)).map((row) => [row.key, row.value]))
  return {
    hero: parse('hero', rows.get('hero') ?? DEFAULT_HERO), worship: parse('worship', rows.get('worship')), contact: parse('contact', rows.get('contact')),
    about: parse('about', rows.get('about')), welcome: parse('welcome', rows.get('welcome')), privacy: parse('privacy', rows.get('privacy')),
  }
}

/** 운영에서는 동의 문구와 처리방침이 모두 있어야 가입을 받는다(결정 34). */
export const canSignUp = ({ html, consentText }: Settings['privacy']): boolean =>
  process.env.NODE_ENV !== 'production' || Boolean(html.trim() && consentText.trim())

export async function writeSettings(tx: Db, settings: Settings, now: Date): Promise<void> {
  for (const key of Object.keys(shape) as SettingKey[]) {
    await tx.insert(siteSettings).values({ key, value: settings[key], updatedAt: now })
      .onConflictDoUpdate({ target: siteSettings.key, set: { value: settings[key], updatedAt: now } })
  }
}

export async function readSettingFiles(db: Db) {
  const rows = await db.select().from(attachments).where(isNotNull(attachments.settingSlot)).orderBy(asc(attachments.sortOrder))
  return { logo: rows.find((row) => row.settingSlot === 'logo'), photos: rows.filter((row) => row.settingSlot === 'about') }
}
