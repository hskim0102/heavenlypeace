import { eq } from 'drizzle-orm'
import type {
  AboutData, ChurchInfo, HomeData, MenuGroup, PostRow, PracticeItem, PrivacyData, Viewer, WorshipData,
} from '@/lib/contracts'
import type { Ctx } from '@/lib/context'
import { toStanzas } from '@/lib/content/text'
import { posts } from '@/lib/db/schema'
import { boardHref, introExcerpt, listBoards, loadRows, readable, type Board } from '@/lib/boards/rows'
import { listUpcomingPublic } from '@/lib/events/service'
import { canReadIntro, isMember, type Actor } from '@/lib/permissions'
import { toPhoto } from '@/lib/storage/files'
import { nextSunday, nextWeekday } from '@/lib/time'
import { readSettingFiles, readSettings, type Settings } from './settings'

export const CHURCH_NAME = '하늘평화교회'

/** 볼 수 없는 게시판의 이름은 넣지 않는다. */
export function buildMenu(actor: Actor, all: Board[]): MenuGroup[] {
  const items = (group: Board['group']) => all
    .filter((board) => board.group === group && board.slug !== 'notice' && canReadIntro(actor, board))
    .map((board) => ({ label: board.name, href: boardHref(board.slug) }))
  return [
    { key: 'about', label: '하늘평화', href: '/about', items: [{ label: '교회 소개', href: '/about' }, ...items('about'), { label: '예배와 오시는 길', href: '/worship' }] },
    { key: 'word', label: '말씀', href: boardHref('sermon'), items: items('word') },
    { key: 'practice', label: '수련', href: '/practice', items: items('practice') },
    { key: 'together', label: '함께', href: '/events', items: [{ label: '일정', href: '/events' }, ...items('together')] },
    { key: 'nanum', label: '나눔마당', href: '/nanum', membersOnly: true, items: isMember(actor) ? items('nanum') : [] },
  ]
}

async function churchInfo(ctx: Ctx, { contact }: Settings): Promise<ChurchInfo> {
  const { logo } = await readSettingFiles(ctx.db)
  return {
    name: CHURCH_NAME,
    ...(contact.address && { address: contact.address }), ...(contact.phone && { phone: contact.phone }),
    ...(contact.email && { email: contact.email }), ...(contact.mapUrl && { mapUrl: contact.mapUrl }),
    ...(logo && { logo: toPhoto(logo, CHURCH_NAME).thumb }),
  }
}

export async function getChrome(ctx: Ctx, name: string | undefined): Promise<{ viewer: Viewer; menu: MenuGroup[]; church: ChurchInfo }> {
  return {
    viewer: ctx.actor ? { role: ctx.actor.role, ...(name && { name }) } : { role: 'guest' },
    menu: buildMenu(ctx.actor, await listBoards(ctx)),
    church: await churchInfo(ctx, await readSettings(ctx.db)),
  }
}

const toPractice = (board: Board): PracticeItem => {
  const intro = introExcerpt(board.introHtml)
  return { slug: board.slug, name: board.name, href: boardHref(board.slug), ...(intro && { introExcerpt: intro }) }
}
export async function getPractices(ctx: Ctx): Promise<PracticeItem[]> {
  return (await listBoards(ctx)).filter((board) => board.group === 'practice' && canReadIntro(ctx.actor, board)).map(toPractice)
}

export async function getHome(ctx: Ctx): Promise<HomeData> {
  const settings = await readSettings(ctx.db)
  const all = await listBoards(ctx)
  const open = readable(ctx.actor, all)
  const newest = async (slug: string): Promise<PostRow | undefined> => {
    const board = open.find((item) => item.slug === slug)
    return board && (await loadRows(ctx, eq(posts.boardId, board.id), { limit: 1 }))[0]
  }
  const sermon = await newest('sermon')
  const poem = await newest('poem')
  const [poemBody] = poem ? await ctx.db.select({ bodyHtml: posts.bodyHtml }).from(posts).where(eq(posts.id, poem.id)) : []
  const { hero, worship, welcome } = settings
  const primary = worship.items.find((item) => item.isPrimary)
  return {
    hero: {
      ...(hero.line1 && { line1: hero.line1 }), ...(hero.line2 && { line2: hero.line2 }), ...(hero.intro && { intro: hero.intro }),
      ...(hero.verse && { verse: hero.verse }), ...(hero.verseRef && { verseRef: hero.verseRef }),
    },
    nextSunday: nextSunday(ctx.now),
    ...(primary?.weekday !== undefined && { primaryWorshipDate: nextWeekday(ctx.now, primary.weekday) }),
    ...(primary && { primaryWorship: primary }), otherWorship: worship.items.filter((item) => item !== primary),
    ...(sermon && { sermon: { title: sermon.title, href: sermon.href, createdAt: sermon.createdAt, excerpt: sermon.excerpt ?? '' } }),
    ...(poem && { poem: { title: poem.title, href: poem.href, stanzas: toStanzas(poemBody?.bodyHtml ?? '') } }),
    practices: all.filter((board) => board.group === 'practice' && canReadIntro(ctx.actor, board)).map(toPractice),
    events: await listUpcomingPublic(ctx, 3),
    ...(welcome.html && { welcomeHtml: welcome.html }),
    church: await churchInfo(ctx, settings),
  }
}

export async function getAbout(ctx: Ctx): Promise<AboutData> {
  const { about } = await readSettings(ctx.db)
  const { photos } = await readSettingFiles(ctx.db)
  return {
    ...(about.introHtml && { introHtml: about.introHtml }), ...(about.pastorName && { pastorName: about.pastorName }),
    ...(about.pastorGreetingHtml && { pastorGreetingHtml: about.pastorGreetingHtml }),
    photos: photos.map((row, index) => toPhoto(row, `${CHURCH_NAME}, 사진 ${index + 1}`)),
  }
}
export async function getWorship(ctx: Ctx): Promise<WorshipData> {
  const settings = await readSettings(ctx.db)
  return { worship: settings.worship.items, church: await churchInfo(ctx, settings), ...(settings.welcome.html && { welcomeHtml: settings.welcome.html }) }
}
export async function getPrivacy(ctx: Ctx): Promise<PrivacyData> {
  const { privacy } = await readSettings(ctx.db)
  return privacy.html ? { html: privacy.html, ...(privacy.updatedAt && { updatedAt: privacy.updatedAt }) } : {}
}
