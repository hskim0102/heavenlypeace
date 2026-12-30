import type { Metadata } from 'next'
import { BoardNav } from '@/components/board/BoardNav'
import { GROUP } from '@/components/board/groups'
import { EventsView } from '@/components/events/EventsView'
import { PageTop } from '@/components/site/PageTop'
import { str, type Search } from '@/components/ui/params'
import { getEventsPage } from '@/lib/events/queries'
import { getChrome } from '@/lib/site/queries'

export const metadata: Metadata = { title: '일정' }

export default async function Page({ searchParams }: { searchParams: Search }) {
  const q = await searchParams
  const [data, chrome] = await Promise.all([getEventsPage({ month: str(q.month), open: str(q.open) }), getChrome()])
  const siblings = chrome.menu.find((g) => g.key === 'together')?.items.filter((i) => i.href !== '/events') ?? []
  return (
    <>
      <PageTop title="일정" group="함께" scene="day" />
      <div className="wrap cols two">
        <BoardNav boards={siblings.map((i) => ({ slug: i.href, name: i.label, href: i.href }))} current="/events" home={GROUP.together.home} label="함께 게시판" />
        <EventsView key={`${data.month}-${data.openId ?? ''}`} data={data} />
      </div>
    </>
  )
}
