// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { GET, POST } from '@/app/api/site/use-case-views/route'
import { USECASE_EXAMPLES } from '@/lib/site/usecase-library-examples'

const first = vi.fn()
const bind = vi.fn(() => ({ first }))
const all = vi.fn()
const prepare = vi.fn(() => ({ bind, all }))
type ViewResponse = { counts: Record<string, number>; isPreview: boolean }

const env = { APP_ENV: 'production', D1: { prepare } }
vi.mock('@opennextjs/cloudflare', () => ({ getCloudflareContext: async () => ({ env }) }))

function viewRequest(slug: string, headers?: HeadersInit) {
  const requestHeaders = new Headers(headers)
  requestHeaders.set('Content-Type', 'application/json')
  return new Request('https://noumi.ai/api/site/use-case-views', {
    method: 'POST',
    headers: requestHeaders,
    body: JSON.stringify({ slug }),
  })
}

describe('Use case view counts', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    env.APP_ENV = 'production'
    first.mockResolvedValue({ views: 1 })
    all.mockResolvedValue({ results: [] })
  })

  it('shows the existing card counts on launch with an empty database', async () => {
    const response = await GET()
    const result = (await response.json()) as ViewResponse
    expect(response.headers.get('Cache-Control')).toBe('no-store')
    expect(result).toEqual({
      isPreview: false,
      counts: Object.fromEntries(
        USECASE_EXAMPLES.map(({ slug, initialViews }) => [slug, initialViews]),
      ),
    })
    expect(Object.values(result.counts).every((count) => count > 0)).toBe(true)
  })

  it('adds persistent visits to the public baseline and preserves existing preview counts', async () => {
    const example = USECASE_EXAMPLES.find(
      ({ localViewBaseline }) => localViewBaseline !== undefined,
    )!
    const { slug, initialViews, localViewBaseline } = example
    const previouslyRecorded = initialViews - localViewBaseline!
    all.mockResolvedValue({ results: [{ slug, views: previouslyRecorded }] })
    env.APP_ENV = 'local'
    const preview = (await (await GET()).json()) as ViewResponse
    expect(preview.isPreview).toBe(true)
    expect(preview.counts[slug]).toBe(initialViews)

    all.mockResolvedValue({ results: [{ slug, views: 7 }] })
    env.APP_ENV = 'production'
    const live = (await (await GET()).json()) as ViewResponse
    expect(live.isPreview).toBe(false)
    expect(live.counts[slug]).toBe(initialViews + 7)
  })

  it('uses the same persistent key for a case and its public URL', async () => {
    for (const slug of ['project-gantt-chart-timeline', 'implementation-timeline']) {
      expect(await (await POST(viewRequest(slug))).json()).toEqual({ views: 1 })
    }
    expect(bind.mock.calls).toEqual([
      ['project-gantt-chart-timeline'],
      ['project-gantt-chart-timeline'],
    ])
  })

  it('ignores speculative and crawler requests and rejects unknown cases', async () => {
    const slug = 'rfp-compliance-matrix'
    expect((await POST(viewRequest(slug, { 'Sec-Purpose': 'prefetch;prerender' }))).status).toBe(
      204,
    )
    expect((await POST(viewRequest(slug, { 'User-Agent': 'Googlebot' }))).status).toBe(204)
    expect((await POST(viewRequest(slug, { 'Sec-Fetch-Site': 'cross-site' }))).status).toBe(403)
    expect((await POST(viewRequest('all'))).status).toBe(404)
    expect(prepare).not.toHaveBeenCalled()
  })
})
