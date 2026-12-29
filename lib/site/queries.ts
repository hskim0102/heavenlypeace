import 'server-only'
import { cache } from 'react'
import type { AboutData, ChurchInfo, HomeData, MenuGroup, PracticeItem, PrivacyData, Viewer, WorshipData } from '@/lib/contracts'
import { getSessionUser, read } from '@/lib/session/current'
import * as site from './service'

export const getChrome = cache((): Promise<{ viewer: Viewer; menu: MenuGroup[]; church: ChurchInfo }> =>
  read(async (ctx) => site.getChrome(ctx, (await getSessionUser())?.name)))
export const getHome = cache((): Promise<HomeData> => read(site.getHome))
export const getAbout = cache((): Promise<AboutData> => read(site.getAbout))
export const getWorship = cache((): Promise<WorshipData> => read(site.getWorship))
export const getPrivacy = cache((): Promise<PrivacyData> => read(site.getPrivacy))
export const getPractices = cache((): Promise<PracticeItem[]> => read(site.getPractices))
