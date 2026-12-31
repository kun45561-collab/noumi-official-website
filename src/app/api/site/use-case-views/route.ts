import { getCloudflareContext } from '@opennextjs/cloudflare'
import { exampleBySlug, USECASE_CATALOG } from '@/lib/site/usecase-library-examples'

export const dynamic = 'force-dynamic'

const headers = { 'Cache-Control': 'no-store' }

type ViewRow = { slug: string; views: number }

export async function GET() {
  try {
    const { env } = await getCloudflareContext({ async: true })
    const isPreview = (env.APP_ENV ?? process.env.APP_ENV) === 'local'
    const { results } = await env.D1.prepare(
      'SELECT slug, views FROM use_case_view_counts',
    ).all<ViewRow>()
    const saved = new Map(results.map(({ slug, views }) => [slug, views]))
    const counts = Object.fromEntries(
      // A new card already displays zero. Add it to the live counts on its first real visit.
      USECASE_CATALOG.filter(({ slug, initialViews }) => initialViews > 0 || saved.has(slug)).map(
        ({ slug, initialViews, localViewBaseline }) => {
          // The internal database already holds the visits included in the launch baseline.
          const baseline = isPreview ? (localViewBaseline ?? initialViews) : initialViews
          return [slug, baseline + (saved.get(slug) ?? 0)]
        },
      ),
    )
    return Response.json({ counts, isPreview }, { headers })
  } catch (error) {
    console.error('[use-case-views] read failed', error)
    return new Response(null, { status: 503, headers })
  }
}

export async function POST(request: Request) {
  const site = request.headers.get('sec-fetch-site')
  if (site && site !== 'same-origin') return new Response(null, { status: 403, headers })

  const purpose = request.headers.get('sec-purpose') ?? request.headers.get('purpose') ?? ''
  const userAgent = request.headers.get('user-agent') ?? ''
  if (
    /prefetch|prerender/i.test(purpose) ||
    /bot\b|crawler|spider|slurp|facebookexternalhit/i.test(userAgent)
  ) {
    return new Response(null, { status: 204, headers })
  }

  if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') {
    return new Response(null, { status: 415, headers })
  }
  const data: unknown = await request.json().catch((): null => null)
  if (!data || typeof data !== 'object' || !('slug' in data) || typeof data.slug !== 'string') {
    return new Response(null, { status: 400, headers })
  }
  const example = exampleBySlug(data.slug)
  if (!example) return new Response(null, { status: 404, headers })

  try {
    const { env } = await getCloudflareContext({ async: true })
    // One write handles the first view, concurrent opens, and publication status together.
    const view = await env.D1.prepare(
      `
        INSERT INTO use_case_view_counts (slug, views)
        SELECT slug, 1 FROM use_case_library_entries WHERE slug = ? AND _status = 'published'
        ON CONFLICT(slug) DO UPDATE SET views = use_case_view_counts.views + 1
        RETURNING views
      `,
    )
      .bind(example.slug)
      .first<Pick<ViewRow, 'views'>>()
    if (!view) return new Response(null, { status: 404, headers })
    return Response.json(view, { headers })
  } catch (error) {
    console.error('[use-case-views] increment failed', error)
    return new Response(null, { status: 503, headers })
  }
}
