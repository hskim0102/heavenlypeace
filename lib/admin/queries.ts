import 'server-only'
import type { Access, AdminBoard, AdminBoardRow, AdminHome, AdminMembers, AdminSettings, EventItem, EventsPage } from '@/lib/contracts'
import * as events from '@/lib/events/service'
import { read } from '@/lib/session/current'
import * as admin from './service'

export const getAdminHome = (): Promise<Access<AdminHome>> => read(admin.getAdminHome)
export const getAdminMembers = (q: { page?: string; q?: string }): Promise<Access<AdminMembers>> => read((ctx) => admin.getAdminMembers(ctx, q))
export const getAdminBoards = (): Promise<Access<AdminBoardRow[]>> => read(admin.getAdminBoards)
export const getAdminBoard = (slug: string): Promise<Access<AdminBoard>> => read((ctx) => admin.getAdminBoard(ctx, slug))
export const getAdminEvents = (q: { month?: string }): Promise<Access<EventsPage>> => read((ctx) => events.getAdminEvents(ctx, q))
export const getAdminEvent = (id: string): Promise<Access<EventItem>> => read((ctx) => events.getAdminEvent(ctx, id))
export const getAdminSettings = (): Promise<Access<AdminSettings>> => read(admin.getAdminSettings)
