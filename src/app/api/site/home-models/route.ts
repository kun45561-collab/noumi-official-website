import { denyNonSiteAdmin } from '@/lib/site/admin-access'
import { readHomeModels, writeHomeModels } from '@/lib/site/home-models'

export const dynamic = 'force-dynamic'

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
}

export async function GET() {
  try {
    return json(await readHomeModels())
  } catch {
    return json({ error: 'settings_unavailable' }, 503)
  }
}

function isSameSiteRequest(request: Request) {
  const source = request.headers.get('sec-fetch-site')
  if (source && source !== 'same-origin') return false
  const origin = request.headers.get('origin')
  if (!origin) return true
  try {
    const url = new URL(origin)
    return (
      ['http:', 'https:'].includes(url.protocol) &&
      url.host === (request.headers.get('host') || new URL(request.url).host)
    )
  } catch {
    return false
  }
}

export async function PUT(request: Request) {
  if (!isSameSiteRequest(request)) return json({ error: 'forbidden' }, 403)
  if (
    request.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() !== 'application/json'
  )
    return json({ error: 'expected_json' }, 415)
  if (Number(request.headers.get('content-length')) > 4096)
    return json({ error: 'body_too_large' }, 413)

  const denied = await denyNonSiteAdmin(request)
  if (denied) return denied
  let data
  try {
    const body = await request.text()
    if (body.length > 4096) return json({ error: 'body_too_large' }, 413)
    data = JSON.parse(body)
  } catch {
    return json({ error: 'invalid_json' }, 400)
  }

  try {
    const result = await writeHomeModels(data?.models, data?.version)
    if (result.error) return json(result, result.error === 'version_conflict' ? 409 : 400)
    return json(result)
  } catch {
    return json({ error: 'settings_unavailable' }, 503)
  }
}
