import type { MetadataRoute } from 'next'
import { connection } from 'next/server'
import { getDb, safeError } from '@/lib/db/client'
import { publicPages } from '@/lib/site/sitemap'
import { siteUrl } from '@/lib/site/url'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection() // 빌드할 때 굳지 않게 한다
  try {
    const pages = await publicPages({ db: getDb(), actor: null, now: new Date() })
    return pages.map(({ path, updatedAt }) => ({ url: `${siteUrl()}${path}`, ...(updatedAt && { lastModified: updatedAt }) }))
  } catch (error) {
    throw safeError(error)
  }
}
