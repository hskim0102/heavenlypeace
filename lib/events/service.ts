import { and, asc, eq, gte, lte, type SQL } from 'drizzle-orm'
import type { Access, EventItem, EventsPage, FormResult, Month } from '@/lib/contracts'
import type { Ctx } from '@/lib/context'
import { events } from '@/lib/db/schema'
import { checked, denied, Errors, invalid, line, notFound, parseId, text } from '@/lib/form'
import { canAdmin, isMember } from '@/lib/permissions'
import { isDate, isTime, kstDate, monthRange, parseMonth } from '@/lib/time'

type Row = typeof events.$inferSelect
const NO_EVENT = '일정을 찾을 수 없습니다. 이미 지워졌을 수 있습니다.'

export const eventHref = (row: Pick<Row, 'id' | 'startDate'>) => `/events?month=${row.startDate.slice(0, 7)}&open=${row.id}#event-${row.id}`
const toItem = (row: Row): EventItem => ({
  id: row.id, title: row.title, startDate: row.startDate, endDate: row.endDate, allDay: row.startTime === null,
  ...(row.startTime && { startTime: row.startTime.slice(0, 5) }), ...(row.endTime && { endTime: row.endTime.slice(0, 5) }),
  ...(row.place && { place: row.place }), ...(row.description && { description: row.description }),
  visibility: row.visibility, href: eventHref(row),
})
const query = async ({ db, actor }: Ctx, where: SQL | undefined, limit = 500) =>
  (await db.select().from(events).where(and(where, isMember(actor) ? undefined : eq(events.visibility, 'public')))
    .orderBy(asc(events.startDate), asc(events.startTime), asc(events.id)).limit(limit)).map(toItem)

/** 여러 날 일정은 걸친 달 모두에 나온다. */
export function listMonth(ctx: Ctx, month: Month): Promise<EventItem[]> {
  const { first, last } = monthRange(month)
  return query(ctx, and(lte(events.startDate, last), gte(events.endDate, first)))
}
/** 첫 화면용. 교인이 보더라도 공개 일정만 준다. */
export const listUpcomingPublic = (ctx: Ctx, limit: number): Promise<EventItem[]> =>
  query(ctx, and(eq(events.visibility, 'public'), gte(events.endDate, kstDate(ctx.now))), limit)

/** 진행 중인 일정도 끝나는 날까지 나온다. */
export const listUpcoming = (ctx: Ctx, limit: number): Promise<EventItem[]> => query(ctx, gte(events.endDate, kstDate(ctx.now)), limit)

export async function getEventsPage(ctx: Ctx, q: { month?: string; open?: string }): Promise<EventsPage> {
  const month = parseMonth(q.month, ctx.now)
  const items = await listMonth(ctx, month)
  const openId = parseId(q.open ?? '')
  return { month, today: kstDate(ctx.now), events: items, ...(openId !== null && items.some((item) => item.id === openId) && { openId }) }
}

const blocked = (ctx: Ctx): { access: 'login' | 'pending' | 'forbidden' } =>
  ({ access: ctx.actor === null ? 'login' : ctx.actor.role === 'pending' ? 'pending' : 'forbidden' })
export async function getAdminEvents(ctx: Ctx, q: { month?: string }): Promise<Access<EventsPage>> {
  return canAdmin(ctx.actor) ? { access: 'ok', data: await getEventsPage(ctx, q) } : blocked(ctx)
}
export async function getAdminEvent(ctx: Ctx, idText: string): Promise<Access<EventItem>> {
  if (!canAdmin(ctx.actor)) return blocked(ctx)
  const id = parseId(idText)
  const [row] = id === null ? [] : await ctx.db.select().from(events).where(eq(events.id, id))
  return row ? { access: 'ok', data: toItem(row) } : { access: 'notfound' }
}

export async function saveEvent({ db, actor, now }: Ctx, form: FormData): Promise<FormResult> {
  if (!canAdmin(actor)) return denied(actor)
  const allDay = checked(form, 'allDay')
  const values = {
    title: line(form, 'title'), startDate: text(form, 'startDate'), endDate: text(form, 'endDate') || text(form, 'startDate'),
    startTime: allDay ? '' : text(form, 'startTime'), endTime: allDay ? '' : text(form, 'endTime'),
    place: line(form, 'place'), description: text(form, 'description').replace(/\r\n?/g, '\n').trim(), visibility: text(form, 'visibility') || 'member',
  }
  const errors = new Errors()
  if (!values.title) errors.add('title', '일정 이름을 적어 주세요.')
  else if (Array.from(values.title).length > 100) errors.add('title', '일정 이름은 100자까지 적을 수 있습니다.')
  const started = isDate(values.startDate)
  if (!started) errors.add('startDate', '시작 날짜를 골라 주세요.')
  if (text(form, 'endDate') && !isDate(values.endDate)) errors.add('endDate', '끝 날짜를 다시 골라 주세요.')
  if (values.startTime && !isTime(values.startTime)) errors.add('startTime', '시작 시간을 다시 골라 주세요.')
  if (values.endTime && !isTime(values.endTime)) errors.add('endTime', '끝 시간을 다시 골라 주세요.')
  if (values.endTime && !values.startTime) errors.add('startTime', '시작 시간을 골라 주세요.')
  const late = '끝나는 때가 시작보다 빠릅니다. 다시 골라 주세요.'
  if (started && values.endDate < values.startDate) errors.add('endDate', late)
  else if (values.endDate === values.startDate && values.endTime && values.endTime < values.startTime) errors.add('endTime', late)
  if (values.place.length > 100) errors.add('place', '장소는 100자까지 적을 수 있습니다.')
  if (values.description.length > 2000) errors.add('description', '설명은 2000자까지 적을 수 있습니다.')
  if (values.visibility !== 'public' && values.visibility !== 'member') errors.add('visibility', '공개 범위를 골라 주세요.')
  if (errors.any) return invalid(errors, { ...values, allDay: allDay ? 'on' : '' })

  const row = { ...values, visibility: values.visibility as 'public' | 'member', startTime: values.startTime || null, endTime: values.endTime || null }
  const done: FormResult = { ok: true, message: '저장했습니다.', redirectTo: `/admin/events?month=${row.startDate.slice(0, 7)}` }
  const idText = text(form, 'id')
  if (!idText) {
    await db.insert(events).values({ ...row, createdAt: now })
    return done
  }
  const id = parseId(idText)
  const updated = id === null ? [] : await db.update(events).set(row).where(eq(events.id, id)).returning({ id: events.id })
  return updated.length ? done : notFound(NO_EVENT)
}

export async function deleteEvent({ db, actor }: Ctx, form: FormData): Promise<FormResult> {
  if (!canAdmin(actor)) return denied(actor)
  const id = parseId(text(form, 'id'))
  const [row] = id === null ? [] : await db.delete(events).where(eq(events.id, id)).returning({ startDate: events.startDate })
  return row ? { ok: true, message: '일정을 지웠습니다.', redirectTo: `/admin/events?month=${row.startDate.slice(0, 7)}` } : notFound(NO_EVENT)
}
