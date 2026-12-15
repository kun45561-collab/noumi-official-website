import { z } from 'zod'
import { getCloudflareContext } from '@opennextjs/cloudflare'
import { isCmsRequestUser } from '@/access/cms'
import { getSitePayloadClient } from '@/lib/site/payload-client'

export const dynamic = 'force-dynamic'
const headers = { 'Cache-Control': 'private, no-store' }

export async function GET(request: Request) {
  const payload = await getSitePayloadClient()
  const { user } = await payload.auth({ headers: request.headers })
  if (!isCmsRequestUser(user)) return new Response(null, { status: 403, headers })
  const id = Number(new URL(request.url).searchParams.get('id'))
  if (!Number.isSafeInteger(id) || id <= 0) return new Response(null, { status: 400, headers })
  const { env } = await getCloudflareContext({ async: true })
  const metrics = await env.D1.prepare(
    'SELECT views, clicks FROM banner_metrics WHERE banner_id = ?',
  )
    .bind(id)
    .first()
  return Response.json(metrics ?? { views: 0, clicks: 0 }, { headers })
}

// Aggregate counters only. No visitor identifiers, URLs or request bodies are stored.
export async function POST(request: Request) {
  if (request.headers.get('sec-fetch-site') !== 'same-origin')
    return new Response(null, { status: 403 })
  if (
    request.headers.get('content-type') !== 'application/json' ||
    Number(request.headers.get('content-length')) > 256
  )
    return new Response(null, { status: 400 })
  if (/bot\b|spider|crawler|slurp/i.test(request.headers.get('user-agent') || ''))
    return new Response(null, { status: 204 })
  const parsed = z
    .object({
      id: z.number().int().positive(),
      event: z.enum(['view', 'click']),
      createdAt: z.string().max(40),
    })
    .safeParse(await request.json().catch((): null => null))
  if (!parsed.success) return new Response(null, { status: 400 })
  const data = parsed.data
  const { env } = await getCloudflareContext({ async: true })
  const at = new Date().toISOString()
  const click = data.event === 'click' ? 1 : 0
  await env.D1.prepare(
    `INSERT INTO banner_metrics(banner_id,views,clicks)
 SELECT id,?,? FROM banners WHERE id=? AND created_at=? AND enabled=1 AND _status='published'
 AND (starts_at IS NULL OR starts_at<=?) AND (ends_at IS NULL OR ends_at>?)
 AND (?=0 OR (href IS NOT NULL AND href<>''))
 ON CONFLICT(banner_id) DO UPDATE SET views=views+excluded.views, clicks=clicks+excluded.clicks`,
  )
    .bind(1 - click, click, data.id, data.createdAt, at, at, click)
    .run()
  return new Response(null, { status: 204 })
}
