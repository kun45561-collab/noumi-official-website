import 'server-only'
import { getCloudflareContext } from '@opennextjs/cloudflare'
import type { BannerFeed, PublicBanner } from './banner'

// Read only the published table. Never serialize drafts, future copy or internal campaign titles.
export async function getBannerFeed(): Promise<BannerFeed> {
  const { env } = await getCloudflareContext({ async: true })
  const now = new Date()
  const time = now.toISOString()
  const [active, future] = await env.D1.batch<PublicBanner & { nextStart: string | null }>([
    env.D1.prepare(
      `SELECT id, created_at AS createdAt, message, mobile_message AS mobileMessage, cta, href, color,
        dismissible, scope, CASE WHEN scope='paths' THEN paths END AS paths, ends_at AS endsAt
      FROM banners WHERE _status='published' AND enabled=1
        AND (starts_at IS NULL OR starts_at<=?) AND (ends_at IS NULL OR ends_at>?)
      ORDER BY priority DESC, updated_at DESC, id DESC`,
    ).bind(time, time),
    env.D1.prepare(
      `SELECT min(starts_at) AS nextStart FROM banners
      WHERE _status='published' AND enabled=1 AND starts_at>?`,
    ).bind(time),
  ])
  const next = future.results[0]?.nextStart
  return {
    items: active.results.map((row) => ({ ...row, dismissible: Boolean(row.dismissible) })),
    nextAt: next ? Date.parse(next) : null,
    generatedAt: now.getTime(),
  }
}

// A branch preview may run against a database that has not received the migration yet.
export async function initialBannerFeed(): Promise<BannerFeed> {
  try {
    return await getBannerFeed()
  } catch {
    console.warn('[banner] cannot read published campaigns')
    return { items: [], nextAt: null, generatedAt: Date.now() }
  }
}
