import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const openNext = vi.hoisted(() => ({ fetch: vi.fn() }))
vi.mock('../../.open-next/worker.js', () => ({ default: openNext }))
import worker from '../../worker'
import { renamedResources } from '../../src/lib/site/free-library-slugs'

type Ctx = Parameters<typeof worker.fetch>[2]
type Env = Parameters<typeof worker.fetch>[1]

/** 测试上下文与已登记的 waitUntil 任务。 */
type TestContext = {
  ctx: Ctx
  tasks: Promise<unknown>[]
}

/** 记录 waitUntil 任务的测试上下文。 */
function createContext(): TestContext {
  const tasks: Promise<unknown>[] = []
  const ctx = {
    passThroughOnException: (): void => undefined,
    props: {},
    waitUntil: (task: Promise<unknown>): void => {
      tasks.push(task)
    },
  } as unknown as Ctx

  return { ctx, tasks }
}

/** 内存版 Cache API 形状，只包含 worker 用到的部分。 */
type MemoryCache = {
  entries: Map<string, Response>
  match: (key: Request) => Promise<Response | undefined>
  put: (key: Request, response: Response) => Promise<void>
  delete: (key: Request) => Promise<boolean>
}

/** 内存版 Cache API，只实现 worker 用到的 match/put/delete。 */
function createMemoryCache(): MemoryCache {
  const entries = new Map<string, Response>()

  return {
    entries,
    match: vi.fn(async (key: Request) => entries.get(key.url)?.clone()),
    put: vi.fn(async (key: Request, response: Response) => {
      entries.set(key.url, response.clone())
    }),
    delete: vi.fn(async (key: Request) => entries.delete(key.url)),
  }
}

/** 构造只带 D1 空查询与 R2 的 env。 */
function createEnv(
  r2Get: (key: string) => Promise<unknown>,
  r2Delete: (key: string) => Promise<void> = async () => undefined,
): Env {
  return {
    D1: { prepare: () => ({ bind: () => ({ first: async (): Promise<null> => null }) }) },
    R2: { delete: vi.fn(r2Delete), get: r2Get },
  } as unknown as Env
}

const SNAPSHOT_HTML = '<!doctype html><html><body>Cached snapshot</body></html>'
const SNAPSHOT_REVISION = 'rev-1'
/** 旧构建快照：样式表排在前，失效的构建脚本排在资源校验上限之外。 */
const STALE_SCRIPT_SNAPSHOT_HTML = `<!doctype html><html><head><title>About | Noumi</title>${Array.from(
  { length: 5 },
  (_, index) => `<link rel="stylesheet" href="/_next/static/css/style-${index}.css">`,
).join(
  '',
)}<script src="/_next/static/chunks/old-main-app.js"></script></head><body>Cached snapshot</body></html>`

/** 让 R2 返回当前版本的内容版本与页面快照，dirty marker 不存在。 */
function r2WithSnapshot(html = SNAPSHOT_HTML) {
  return vi.fn(async (key: string) => {
    if (key.endsWith('/dirty.json')) return null
    if (key.endsWith('/revision.json')) {
      return { json: async () => ({ revision: SNAPSHOT_REVISION }) }
    }
    if (key.includes('/html/')) {
      return {
        customMetadata: { revision: SNAPSHOT_REVISION },
        httpMetadata: { contentType: 'text/html; charset=utf-8' },
        text: async () => html,
      }
    }
    return null
  })
}

let memoryCache: MemoryCache

beforeEach(() => {
  memoryCache = createMemoryCache()
  vi.stubGlobal('caches', { default: memoryCache })
  openNext.fetch.mockReset()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('HTML snapshot edge cache', () => {
  it.each([
    ['GET', '/resources/unknown'],
    ['HEAD', '/resources/unknown'],
    ['GET', '/resources/unknown.html'],
  ])(
    'restores missing resource status for %s %s before caching or redirecting',
    async (method, path) => {
      openNext.fetch.mockImplementation(
        async (req: Request) =>
          new Response(req.method === 'HEAD' ? null : 'Resource not found', {
            headers: {
              'content-type': 'text/html',
              'x-noumi-missing-resource': '1',
              'x-robots-tag': 'noindex',
              'cache-control': 'private, no-store',
            },
          }),
      )
      const env = createEnv(async () => null)
      const request = new Request('https://noumi.ai' + path, { method })
      const result = await worker.fetch(request, env, createContext().ctx)
      expect(result.status).toBe(404)
      expect(result.headers.get('x-robots-tag')).toBe('noindex')
      expect(result.headers.get('cache-control')).toContain('no-store')
      expect(result.headers.has('x-noumi-missing-resource')).toBe(false)
      expect(await result.text()).toBe(method === 'HEAD' ? '' : 'Resource not found')
      expect(memoryCache.put).not.toHaveBeenCalled()
    },
  )

  it('never replays a warm cache entry for a retired resource URL', async () => {
    const r2Get = r2WithSnapshot()
    const env = createEnv(r2Get)
    for (const [old, current] of Object.entries(renamedResources)) {
      const url = 'https://noumi.ai/resources/' + old
      const key =
        url + '?__official_build=current-build&__official_snapshot_revision=' + SNAPSHOT_REVISION
      memoryCache.entries.set(key, new Response(SNAPSHOT_HTML))
      const response = await worker.fetch(new Request(url), env, createContext().ctx)
      expect(response.status).toBe(301)
      expect(response.headers.get('location')).toBe('https://noumi.ai/resources/' + current)
    }
    expect(memoryCache.match).not.toHaveBeenCalled()
    expect(r2Get).not.toHaveBeenCalled()
    expect(openNext.fetch).not.toHaveBeenCalled()
  })

  it('returns Gone before reading a stale Product Manager snapshot', async () => {
    const get = vi.fn(r2WithSnapshot())
    const response = await worker.fetch(
      new Request('https://noumi.ai/use-cases/product-manager?source=old'),
      createEnv(get),
      createContext().ctx,
    )
    expect(response.status).toBe(410)
    expect(get).not.toHaveBeenCalled()
    expect(openNext.fetch).not.toHaveBeenCalled()
  })

  it('stores a snapshot hit in the edge cache', async () => {
    const { ctx, tasks } = createContext()

    const response = await worker.fetch(
      new Request('https://noumi.ai/about'),
      createEnv(r2WithSnapshot()),
      ctx,
    )
    await Promise.all(tasks)

    expect(await response.text()).toContain('Cached snapshot')
    expect(memoryCache.put).toHaveBeenCalledTimes(1)
    expect([...memoryCache.entries.keys()]).toEqual([
      `https://noumi.ai/about?__official_build=current-build&__official_snapshot_revision=${SNAPSHOT_REVISION}`,
    ])
  })

  it.each(['', '__official_build=previous-build&'])(
    'does not serve HTML from an earlier build with unchanged CMS content (%s)',
    async (prefix) => {
      const url = 'https://noumi.ai/resources'
      memoryCache.entries.set(
        url + '?' + prefix + '__official_snapshot_revision=' + SNAPSHOT_REVISION,
        new Response('Stale menu'),
      )
      const response = await worker.fetch(
        new Request(url),
        createEnv(r2WithSnapshot()),
        createContext().ctx,
      )
      expect(await response.text()).toBe(SNAPSHOT_HTML)
    },
  )

  it('serves the second request from cache without reading the R2 snapshot', async () => {
    const warm = createContext()
    await worker.fetch(new Request('https://noumi.ai/about'), createEnv(r2WithSnapshot()), warm.ctx)
    await Promise.all(warm.tasks)

    const r2Get = r2WithSnapshot()
    const { ctx } = createContext()
    const response = await worker.fetch(
      new Request('https://noumi.ai/about'),
      createEnv(r2Get),
      ctx,
    )

    expect(await response.text()).toContain('Cached snapshot')
    expect(response.headers.get('x-official-snapshot')).toBe('hit')
    expect(r2Get.mock.calls.map(([key]) => String(key)).sort()).toEqual([
      'official-site-snapshots/dirty.json',
      'official-site-snapshots/revision.json',
    ])
    expect(openNext.fetch).not.toHaveBeenCalled()
  })

  it('drops a snapshot written under an older content revision', async () => {
    openNext.fetch.mockResolvedValueOnce(new Response('Fresh SSR'))
    const r2Get = vi.fn(async (key: string) => {
      if (key.endsWith('/dirty.json')) return null
      if (key.endsWith('/revision.json')) return { json: async () => ({ revision: 'rev-2' }) }
      if (key.includes('/html/')) {
        return {
          customMetadata: { revision: 'rev-1' },
          httpMetadata: { contentType: 'text/html; charset=utf-8' },
          text: async () => SNAPSHOT_HTML,
        }
      }
      return null
    })
    const r2Delete = vi.fn(async () => undefined)
    const response = await worker.fetch(
      new Request('https://noumi.ai/about'),
      createEnv(r2Get, r2Delete),
      createContext().ctx,
    )

    expect(await response.text()).toBe('Fresh SSR')
    expect(r2Delete).toHaveBeenCalledWith('official-site-snapshots/html/about/index.html')
    expect(memoryCache.put).not.toHaveBeenCalled()
  })

  it('drops a snapshot whose build scripts are no longer in the deployment', async () => {
    openNext.fetch.mockResolvedValueOnce(new Response('Fresh SSR'))
    const r2Delete = vi.fn(async () => undefined)
    const env = {
      ...createEnv(r2WithSnapshot(STALE_SCRIPT_SNAPSHOT_HTML), r2Delete),
      ASSETS: {
        fetch: vi.fn(
          async (request: Request) =>
            new Response(null, {
              headers: {
                'content-type': new URL(request.url).pathname.endsWith('.css')
                  ? 'text/css'
                  : 'text/html; charset=utf-8',
              },
            }),
        ),
      },
    } as unknown as Env
    const response = await worker.fetch(
      new Request('https://noumi.ai/about'),
      env,
      createContext().ctx,
    )

    expect(await response.text()).toBe('Fresh SSR')
    expect(r2Delete).toHaveBeenCalledWith('official-site-snapshots/html/about/index.html')
  })

  it('drops the cached entry when the snapshot is marked dirty', async () => {
    const { ctx, tasks } = createContext()
    await worker.fetch(new Request('https://noumi.ai/about'), createEnv(r2WithSnapshot()), ctx)
    await Promise.all(tasks)

    openNext.fetch.mockResolvedValueOnce(new Response('Fresh SSR'))
    const r2Get = vi.fn(async (key: string) => {
      if (key.endsWith('/dirty.json')) return { text: async () => '{}' }
      if (key.endsWith('/revision.json')) {
        return { json: async () => ({ revision: SNAPSHOT_REVISION }) }
      }
      return null
    })
    const response = await worker.fetch(
      new Request('https://noumi.ai/about'),
      createEnv(r2Get),
      createContext().ctx,
    )

    expect(await response.text()).toBe('Fresh SSR')
    expect(memoryCache.delete).toHaveBeenCalledTimes(1)
  })

  it('bypasses the cache for preview cookies, query strings and bypass headers', async () => {
    const scenarios = [
      new Request('https://noumi.ai/about', { headers: { cookie: '__prerender_bypass=1' } }),
      new Request('https://noumi.ai/about?utm_source=mail'),
      new Request('https://noumi.ai/about', { headers: { 'x-official-snapshot-bypass': '1' } }),
    ]

    for (const request of scenarios) {
      openNext.fetch.mockResolvedValueOnce(new Response('Uncached'))
      const response = await worker.fetch(request, createEnv(r2WithSnapshot()), createContext().ctx)
      expect(await response.text()).toBe('Uncached')
    }

    expect(memoryCache.match).not.toHaveBeenCalled()
    expect(memoryCache.put).not.toHaveBeenCalled()
  })

  it.each(['/compare', '/compare/noumi-vs-chatgpt'])(
    'renders %s with the current build instead of replaying cached HTML',
    async (pathname) => {
      const url = `https://noumi.ai${pathname}`
      memoryCache.entries.set(url, new Response(SNAPSHOT_HTML))
      openNext.fetch.mockResolvedValueOnce(
        new Response('Current compare page', { headers: { 'content-type': 'text/html' } }),
      )
      const r2Get = r2WithSnapshot()
      const { ctx, tasks } = createContext()

      const response = await worker.fetch(new Request(url), createEnv(r2Get), ctx)

      expect(await response.text()).toBe('Current compare page')
      expect(memoryCache.match).not.toHaveBeenCalled()
      expect(r2Get).not.toHaveBeenCalled()
      expect(tasks).toHaveLength(0)
    },
  )

  it('skips the cache entirely when snapshots are disabled', async () => {
    openNext.fetch.mockResolvedValueOnce(new Response('Preview build'))
    const env = {
      ...createEnv(r2WithSnapshot()),
      NOUMI_DISABLE_SNAPSHOTS: 'true',
    } as unknown as Env

    const response = await worker.fetch(
      new Request('https://preview.staging.noumi.ai/about'),
      env,
      createContext().ctx,
    )

    expect(await response.text()).toBe('Preview build')
    expect(memoryCache.match).not.toHaveBeenCalled()
    expect(memoryCache.put).not.toHaveBeenCalled()
  })

  it('drops and deletes poisoned skeleton or empty-head snapshots from R2', async () => {
    for (const poisonedHtml of [
      '<!doctype html><html><head><title>Blog</title></head><body><main class="page-body route-loading">Loading page content</main></body></html>',
      '<!doctype html><html><head><meta charset="utf-8"/></head><body><main><h1>Article</h1></main></body></html>',
    ]) {
      openNext.fetch.mockResolvedValueOnce(new Response('Fresh SSR'))
      const r2Delete = vi.fn(async () => undefined)
      const response = await worker.fetch(
        new Request('https://noumi.ai/blog/how-to-use-ai-for-rfps'),
        createEnv(r2WithSnapshot(poisonedHtml), r2Delete),
        createContext().ctx,
      )

      expect(await response.text()).toBe('Fresh SSR')
      expect(r2Delete).toHaveBeenCalledWith(
        'official-site-snapshots/html/blog/how-to-use-ai-for-rfps/index.html',
      )
    }
  })

  it('sets a non-empty User-Agent when missing so Next.js emits synchronous head metadata', async () => {
    openNext.fetch.mockResolvedValueOnce(new Response('Fresh SSR'))
    const env = {
      ...createEnv(r2WithSnapshot()),
      NOUMI_DISABLE_SNAPSHOTS: 'true',
    } as unknown as Env

    await worker.fetch(new Request('https://noumi.ai/blog'), env, createContext().ctx)

    const forwarded = openNext.fetch.mock.calls[0]?.[0] as Request | undefined
    expect(forwarded?.headers.get('user-agent')).toBe('NoumiSnapshotBot/1.0')
  })
})
