import 'server-only'
import type { EventsPage } from '@/lib/contracts'
import { read } from '@/lib/session/current'
import * as events from './service'

export const getEventsPage = (q: { month?: string; open?: string }): Promise<EventsPage> => read((ctx) => events.getEventsPage(ctx, q))
