import { expect, it, vi } from 'vitest'

const openNext = vi.hoisted(() => ({ fetch: vi.fn() }))
vi.mock('../../.open-next/worker.js', () => ({ default: openNext }))
import worker from '../../worker'
import { renamedResources } from '../../src/lib/site/free-library-slugs'

it.each([
  ['/use-cases', '/use-cases-library'],
  ['/use-cases/solutions-engineer/', '/use-cases-playbook/presales-consultant'],
])(
  'redirects %s before reading stale HTML snapshots or invoking OpenNext',
  async (path, target) => {
    const readSnapshot = vi.fn(() => {
      throw new Error('Snapshot must not be read')
    })
    const env = { R2: { get: readSnapshot } } as unknown as Parameters<typeof worker.fetch>[1]
    const ctx = {} as Parameters<typeof worker.fetch>[2]
    const response = await worker.fetch(new Request(`https://noumi.ai${path}?from=old`), env, ctx)
    expect(response.status).toBe(301)
    expect(response.headers.get('location')).toBe(`https://noumi.ai${target}?from=old`)
    expect(readSnapshot).not.toHaveBeenCalled()
  },
)

it('redirects legacy Light Systems deep links to the app before reading snapshots', async () => {
  const readSnapshot = vi.fn(() => {
    throw new Error('Snapshot must not be read')
  })
  const env = { R2: { get: readSnapshot } } as unknown as Parameters<typeof worker.fetch>[1]
  const ctx = {} as Parameters<typeof worker.fetch>[2]
  const response = await worker.fetch(
    new Request('https://noumi.ai/light-systems/ls-test?from=old'),
    env,
    ctx,
  )
  expect(response.status).toBe(307)
  expect(response.headers.get('location')).toBe(
    'https://app.noumi.ai/light-systems/ls-test?from=old',
  )
  expect(readSnapshot).not.toHaveBeenCalled()
})

it.each(Object.entries(renamedResources))(
  'redirects retired Free Library links for %s in one hop before the cache',
  async (old, current) => {
    const root = 'https://noumi.ai'
    const from = '/assets/free-library/' + old + '/'
    const to = '/assets/free-library/' + current + '/'
    const paths = [
      ['/resources/' + old, '/resources/' + current],
      ['/resources/' + old + '/', '/resources/' + current],
      [from + old + '.pdf', to + current + '.pdf'],
      [from + 'example.docx', to + 'example.docx'],
      [from + 'share.jpg', to + 'share.jpg'],
    ]
    const read = vi.fn()
    const env = {
      R2: { get: read },
      D1: { prepare: read },
    } as unknown as Parameters<typeof worker.fetch>[1]
    const ctx = {} as Parameters<typeof worker.fetch>[2]
    openNext.fetch.mockClear()
    for (const method of ['GET', 'HEAD']) {
      for (const [source, target] of paths) {
        for (const query of ['', '?utm_source=share&tag=one%2Btwo&tag=three']) {
          const request = new Request(root + source + query, { method })
          const response = await worker.fetch(request, env, ctx)
          expect(response.status).toBe(301)
          expect(response.headers.get('location')).toBe(root + target + query)
        }
      }
    }
    expect(read).not.toHaveBeenCalled()
    expect(openNext.fetch).not.toHaveBeenCalled()
  },
)

it('marks staging redirects noindex without changing the production response', async () => {
  const request = new Request('https://staging.noumi.ai/blog/')
  const env = { APP_ENV: 'staging' } as Parameters<typeof worker.fetch>[1]
  const response = await worker.fetch(request, env, {} as Parameters<typeof worker.fetch>[2])
  expect(response.status).toBe(301)
  expect(response.headers.get('x-robots-tag')).toBe('noindex, nofollow')
  expect(response.headers.get('location')).toBe('https://staging.noumi.ai/blog')
})

it('applies published CMS redirects before snapshot reads and preserves query parameters', async () => {
  const readSnapshot = vi.fn()
  const bind = vi.fn((path: string, status: string) => ({
    first: async () =>
      status === 'published' && path === '/old-campaign'
        ? { target: '/pricing', type: '302' }
        : null,
  }))
  const env = {
    D1: { prepare: () => ({ bind }) },
    R2: { get: readSnapshot },
  } as unknown as Parameters<typeof worker.fetch>[1]
  const response = await worker.fetch(
    new Request('https://noumi.ai/old-campaign?utm_source=test'),
    env,
    {} as Parameters<typeof worker.fetch>[2],
  )
  expect(response.status).toBe(302)
  expect(response.headers.get('location')).toBe('https://noumi.ai/pricing?utm_source=test')
  expect(bind).toHaveBeenCalledWith('/old-campaign', 'published')
  expect(readSnapshot).not.toHaveBeenCalled()
})

it('301s legacy GSC page URLs before reading snapshots or invoking OpenNext', async () => {
  vi.mocked(openNext.fetch).mockClear()
  const readSnapshot = vi.fn(() => {
    throw new Error('Snapshot must not be read')
  })
  const env = { R2: { get: readSnapshot } } as unknown as Parameters<typeof worker.fetch>[1]
  const response = await worker.fetch(
    new Request('https://noumi.ai/blog/ai-writing-assistant?utm_source=test'),
    env,
    {} as Parameters<typeof worker.fetch>[2],
  )
  expect(response.status).toBe(301)
  expect(response.headers.get('location')).toBe(
    'https://noumi.ai/blog/how-to-use-ai-writing-assistant?utm_source=test',
  )
  expect(readSnapshot).not.toHaveBeenCalled()
  expect(openNext.fetch).not.toHaveBeenCalled()
})

it('301s a .html page only when the suffix-free target exists', async () => {
  vi.mocked(openNext.fetch).mockReset()
  vi.mocked(openNext.fetch).mockResolvedValueOnce(new Response(null, { status: 200 }))
  const readSnapshot = vi.fn(() => {
    throw new Error('Snapshot must not be read')
  })
  const env = { R2: { get: readSnapshot } } as unknown as Parameters<typeof worker.fetch>[1]
  const response = await worker.fetch(
    new Request('https://noumi.ai/features/self-evolving-skills.html?utm_source=test'),
    env,
    {} as Parameters<typeof worker.fetch>[2],
  )
  expect(response.status).toBe(301)
  expect(response.headers.get('location')).toBe(
    'https://noumi.ai/features/self-evolving-skills?utm_source=test',
  )
  expect(openNext.fetch).toHaveBeenCalledTimes(1)
  expect(readSnapshot).not.toHaveBeenCalled()
})

it('keeps the 404 when a .html page has no suffix-free target', async () => {
  vi.mocked(openNext.fetch).mockReset()
  vi.mocked(openNext.fetch).mockResolvedValue(new Response('Not found', { status: 404 }))
  const env = {
    D1: { prepare: () => ({ bind: () => ({ first: async (): Promise<null> => null }) }) },
    R2: { get: vi.fn(async () => null) },
  } as unknown as Parameters<typeof worker.fetch>[1]
  const response = await worker.fetch(
    new Request('https://noumi.ai/blog/does-not-exist.html'),
    env,
    { waitUntil: vi.fn() } as unknown as Parameters<typeof worker.fetch>[2],
  )
  expect(response.status).toBe(404)
  expect(openNext.fetch).toHaveBeenCalledTimes(2)
})

it('serves Preview pages directly without stale snapshot reads or writes', async () => {
  vi.mocked(openNext.fetch).mockResolvedValueOnce(new Response('Fresh Preview'))
  const get = vi.fn()
  const put = vi.fn()
  const env = {
    APP_ENV: 'staging',
    NOUMI_DISABLE_SNAPSHOTS: 'true',
    D1: { prepare: () => ({ bind: () => ({ first: async (): Promise<null> => null }) }) },
    R2: { get, put },
  } as unknown as Parameters<typeof worker.fetch>[1]
  const response = await worker.fetch(
    new Request('https://preview.staging.noumi.ai/about'),
    env,
    {} as Parameters<typeof worker.fetch>[2],
  )
  expect(await response.text()).toBe('Fresh Preview')
  expect(response.headers.get('x-robots-tag')).toContain('noindex')
  expect(get).not.toHaveBeenCalled()
  expect(put).not.toHaveBeenCalled()
})

it('proxies PostHog ingest before redirects, snapshots and OpenNext', async () => {
  vi.mocked(openNext.fetch).mockClear()
  const readSnapshot = vi.fn()
  const env = { R2: { get: readSnapshot } } as unknown as Parameters<typeof worker.fetch>[1]
  const ctx = { waitUntil: vi.fn() } as unknown as Parameters<typeof worker.fetch>[2]
  const upstream = vi.fn(
    async (_input: RequestInfo | URL, _init?: RequestInit) => new Response('proxied'),
  )
  vi.stubGlobal('fetch', upstream)

  const response = await worker.fetch(
    new Request('https://noumi.ai/ingest/e/', {
      body: '{"event":"$pageview"}',
      headers: { 'cf-connecting-ip': '203.0.113.9', 'content-type': 'application/json' },
      method: 'POST',
    }),
    env,
    ctx,
  )

  expect(await response.text()).toBe('proxied')
  expect(String(upstream.mock.calls[0]?.[0])).toBe('https://us.i.posthog.com/e/')
  expect(new Headers(upstream.mock.calls[0]?.[1]?.headers).get('x-forwarded-for')).toBe(
    '203.0.113.9',
  )
  expect(readSnapshot).not.toHaveBeenCalled()
  expect(openNext.fetch).not.toHaveBeenCalled()
  vi.unstubAllGlobals()
})
