// @vitest-environment node
import { DatabaseSync, type SQLInputValue } from 'node:sqlite'
import type { SQL } from 'drizzle-orm'
import { SQLiteSyncDialect } from 'drizzle-orm/sqlite-core'
import { up } from '@/migrations/20261228_100000_page_changes'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  db: { prepare: vi.fn() },
  r2: { get: vi.fn(), put: vi.fn() },
  payload: {
    auth: vi.fn(),
    config: { collections: [] as unknown[], globals: [] as unknown[] },
    find: vi.fn(),
    logger: { warn: vi.fn() },
    update: vi.fn(),
  },
}))

vi.mock('@/lib/site/payload-client', () => ({
  getSitePayloadClient: async () => mocks.payload,
}))
vi.mock('@opennextjs/cloudflare', () => ({
  getCloudflareContext: async () => ({ env: { D1: mocks.db, APP_ENV: 'local', R2: mocks.r2 } }),
}))
vi.mock('@/lib/site/official-cms', () => ({
  refreshOfficialSiteSnapshots: vi.fn(),
}))
vi.mock('@/lib/site/official-snapshot-store', () => ({
  acquireOfficialSnapshotRefreshLock: vi.fn(),
  getOfficialSnapshotRefreshState: vi.fn(),
  isOfficialSnapshotRuntimeAvailable: vi.fn(),
  readOfficialSnapshotManifest: vi.fn(),
  readOfficialSnapshotSettings: vi.fn(),
  releaseOfficialSnapshotRefreshLock: vi.fn(),
}))

import { BlogPosts } from '@/collections/BlogPosts'
import { LlmsTxt } from '@/globals/LlmsTxt'
import { adminOrSelfAccess, isCmsRequestUser } from '@/access/cms'
import { DELETE, GET, OPTIONS, POST } from '@/app/api/mcp/route'

/** 生成一个有效的 MCP 初始化请求。 */
function initializeRequest(headers: Record<string, string> = {}) {
  return new Request('https://noumi.test/api/mcp', {
    body: JSON.stringify({
      id: 1,
      jsonrpc: '2.0',
      method: 'initialize',
      params: {
        capabilities: {},
        clientInfo: { name: 'vitest', version: '1.0.0' },
        protocolVersion: '2025-11-25',
      },
    }),
    headers: {
      accept: 'application/json, text/event-stream',
      'content-type': 'application/json',
      ...headers,
    },
    method: 'POST',
  })
}

/** 生成 tools/call 请求。 */
function toolCallRequest(name: string, args: Record<string, unknown>) {
  return new Request('https://noumi.test/api/mcp', {
    body: JSON.stringify({
      id: 2,
      jsonrpc: '2.0',
      method: 'tools/call',
      params: { arguments: args, name },
    }),
    headers: {
      accept: 'application/json, text/event-stream',
      authorization: 'Bearer test-key',
      'content-type': 'application/json',
    },
    method: 'POST',
  })
}

/** 生成 tools/list 请求。 */
function toolsListRequest() {
  return new Request('https://noumi.test/api/mcp', {
    body: JSON.stringify({ id: 2, jsonrpc: '2.0', method: 'tools/list', params: {} }),
    headers: {
      accept: 'application/json, text/event-stream',
      authorization: 'Bearer test-key',
      'content-type': 'application/json',
    },
    method: 'POST',
  })
}

/**
 * 配置下一次认证返回的 Key。
 * @param scopes Key scope
 * @param roles 绑定用户角色
 * @param overrides Key 覆盖字段
 */
function mockKey(
  scopes: string[],
  roles: string[] = ['admin'],
  overrides: Record<string, unknown> = {},
) {
  mocks.payload.auth.mockResolvedValue({
    user: {
      collection: 'mcp-api-keys',
      enabled: true,
      expiresAt: null,
      id: 10,
      label: 'vitest-key',
      lastUsedAt: new Date().toISOString(),
      scopes,
      user: {
        email: 'admin@example.test',
        id: 1,
        roles,
      },
      ...overrides,
    },
  })
}

beforeAll(() => {
  mocks.payload.config.collections = [BlogPosts]
})

beforeEach(() => {
  vi.clearAllMocks()
  mocks.payload.update.mockResolvedValue({})
  mocks.payload.find.mockResolvedValue({
    docs: [],
    hasNextPage: false,
    hasPrevPage: false,
    page: 1,
    totalDocs: 0,
    totalPages: 0,
  })
})

describe('MCP HTTP endpoint', () => {
  it('completes initialize and lists tools', async () => {
    mockKey(['read'])

    const response = await POST(initializeRequest({ authorization: 'Bearer test-key' }))
    expect(response.status).toBe(200)
    const body = (await response.json()) as {
      result?: { protocolVersion?: string; serverInfo?: { name?: string } }
    }
    expect(body.result?.serverInfo?.name).toBe('noumi-cms')
    expect(body.result?.protocolVersion).toBe('2025-11-25')

    const listResponse = await POST(toolsListRequest())
    const listBody = (await listResponse.json()) as {
      result?: { tools?: Array<{ name?: string }> }
    }
    expect(listBody.result?.tools?.map((tool) => tool.name)).toContain('cms_find')
    expect(listBody.result?.tools?.map((tool) => tool.name)).toContain('cms_create')
  })

  it('rejects missing, disabled and expired keys', async () => {
    expect((await POST(initializeRequest())).status).toBe(401)

    mockKey(['read'], ['admin'], { enabled: false })
    expect((await POST(initializeRequest({ authorization: 'Bearer test-key' }))).status).toBe(401)

    mockKey(['read'], ['admin'], { expiresAt: '2020-01-01T00:00:00.000Z' })
    expect((await POST(initializeRequest({ authorization: 'Bearer test-key' }))).status).toBe(401)
  })

  it('rejects untrusted Origins and unsupported methods', async () => {
    mockKey(['read'])

    const badOrigin = await POST(
      initializeRequest({
        authorization: 'Bearer test-key',
        origin: 'https://evil.test',
      }),
    )
    expect(badOrigin.status).toBe(403)

    const retiredStagingOrigin = await POST(
      initializeRequest({
        authorization: 'Bearer test-key',
        origin: 'https://preview.staging.noumi.ai',
      }),
    )
    expect(retiredStagingOrigin.status).toBe(403)

    expect((await GET(new Request('https://noumi.test/api/mcp'))).status).toBe(405)
    expect((await DELETE(new Request('https://noumi.test/api/mcp'))).status).toBe(405)

    const options = await OPTIONS(
      new Request('https://noumi.test/api/mcp', {
        headers: { origin: 'https://noumi.ai' },
        method: 'OPTIONS',
      }),
    )
    expect(options.status).toBe(204)
    expect(options.headers.get('access-control-allow-origin')).toBe('https://noumi.ai')
  })
})

describe('Homepage model settings through MCP', () => {
  async function result(response: Response) {
    const body = (await response.json()) as {
      result: { structuredContent?: unknown; isError?: boolean }
    }
    return body.result
  }
  const models = {
    claude: ['Opus', 'Sonnet'],
    gemini: ['Gemini A', 'Gemini B'],
    gpt: ['GPT A', 'GPT B'],
    deepseek: ['DeepSeek Flash'],
  }
  const args = { models, version: 'v1' }
  it('reads and conditionally updates the same environment as the site settings form', async () => {
    mockKey(['ops'])
    mocks.r2.get.mockResolvedValue({ etag: 'v1', json: async () => models })
    const get = await POST(toolCallRequest('site_home_models_get', {}))
    expect((await result(get)).structuredContent).toEqual(args)

    const updated = { ...models, deepseek: ['Updated Flash'] }
    mocks.r2.put.mockResolvedValue({ etag: 'v2' })
    const put = await POST(toolCallRequest('site_home_models_update', { ...args, models: updated }))
    expect((await result(put)).structuredContent).toEqual({ version: 'v2', models: updated })
    expect(mocks.r2.put).toHaveBeenCalledWith(
      'site-settings/home-models/local.json',
      JSON.stringify(updated),
      expect.objectContaining({ onlyIf: { etagMatches: 'v1' } }),
    )
    mocks.r2.put.mockResolvedValue(null)
    const stale = await POST(toolCallRequest('site_home_models_update', args))
    expect((await result(stale)).isError).toBe(true)
  })

  it('allows only administrators with the ops scope to publish model changes', async () => {
    for (const [scope, role] of [
      ['ops', 'viewer'],
      ['write', 'admin'],
      ['read', 'admin'],
    ]) {
      mockKey([scope], [role])
      const response = await POST(toolCallRequest('site_home_models_update', args))
      expect((await result(response)).isError).toBe(true)
    }
    mockKey(['ops'])
    const invalid = await POST(
      toolCallRequest('site_home_models_update', {
        ...args,
        models: { ...models, deepseek: ['Opus'] },
      }),
    )
    expect((await result(invalid)).isError).toBe(true)
    expect(mocks.r2.put).not.toHaveBeenCalled()
  })
})

describe('MCP permission mechanism', () => {
  it('never treats an MCP key as the CMS user with the same numeric id', () => {
    expect(isCmsRequestUser({ collection: 'mcp-api-keys', id: 1 })).toBe(false)
    expect(isCmsRequestUser({ collection: 'users', id: 1 })).toBe(true)

    const access = adminOrSelfAccess({
      req: { user: { collection: 'mcp-api-keys', id: 1 } },
    } as Parameters<typeof adminOrSelfAccess>[0])

    expect(access).toBe(false)
  })

  it('requires both the key scope and the CMS role', async () => {
    mockKey(['read'])

    const readResponse = await POST(toolCallRequest('cms_find', { collection: 'blog-posts' }))
    const readBody = (await readResponse.json()) as {
      result?: { isError?: boolean }
    }
    expect(readBody.result?.isError).not.toBe(true)
    expect(mocks.payload.find).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'blog-posts',
        overrideAccess: false,
        user: expect.objectContaining({ id: 1 }),
      }),
    )

    const createResponse = await POST(
      toolCallRequest('cms_create', { collection: 'blog-posts', data: { title: 'x' } }),
    )
    const createBody = (await createResponse.json()) as {
      result?: { content?: Array<{ text?: string }>; isError?: boolean }
    }
    expect(createBody.result?.isError).toBe(true)
    expect(createBody.result?.content?.[0]?.text).toContain('insufficient_mcp_scope')
  })

  it('rejects snapshot operations for non-content roles even with ops scope', async () => {
    mockKey(['ops'], ['viewer'])

    const response = await POST(toolCallRequest('site_snapshot_refresh', {}))
    const body = (await response.json()) as {
      result?: { content?: Array<{ text?: string }>; isError?: boolean }
    }
    expect(body.result?.isError).toBe(true)
    expect(body.result?.content?.[0]?.text).toContain('insufficient_cms_role')
  })

  it('passes the MCP publication origin through the trusted Local API context', async () => {
    mockKey(['publish'])
    mocks.payload.update.mockResolvedValue({ id: 1, _status: 'published' })
    await POST(toolCallRequest('cms_publish', { collection: 'blog-posts', id: 1, publish: true }))
    expect(mocks.payload.update).toHaveBeenCalledWith(
      expect.objectContaining({
        context: { pageChangeSource: 'mcp' },
        data: { _status: 'published' },
        draft: false,
        overrideAccess: false,
      }),
    )
  })

  it('never lets update change status and defaults versioned content to drafts', async () => {
    mockKey(['write'])
    mocks.payload.update.mockResolvedValue({ id: 1 })

    await POST(
      toolCallRequest('cms_update', {
        collection: 'blog-posts',
        data: { _status: 'published', htmlCardTitle: 'blocked status' },
        id: 1,
      }),
    )

    expect(mocks.payload.update).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'blog-posts',
        data: { htmlCardTitle: 'blocked status' },
        draft: true,
        overrideAccess: false,
      }),
    )
    const updateArgs = mocks.payload.update.mock.calls[0]?.[0] as
      | { data?: Record<string, unknown> }
      | undefined
    expect(updateArgs?.data).not.toHaveProperty('_status')
  })

  it('exposes the llms global so llms.txt stays editable through MCP', async () => {
    mockKey(['read'])
    mocks.payload.config.globals = [LlmsTxt]

    const response = await POST(toolCallRequest('cms_describe', { slug: 'llms', target: 'global' }))
    const body = (await response.json()) as {
      result?: { content?: Array<{ text?: string }> }
    }
    const described = JSON.parse(body.result?.content?.[0]?.text ?? '{}') as {
      globals?: Array<{ drafts?: boolean; operations?: string[]; slug?: string }>
    }

    expect(described.globals?.[0]).toMatchObject({
      drafts: true,
      operations: ['find', 'update'],
      slug: 'llms',
    })
  })
})

describe('MCP page change reports', () => {
  let sqlite: DatabaseSync
  beforeEach(async () => {
    mockKey(['read'], ['viewer'])
    sqlite = new DatabaseSync(':memory:')
    const dialect = new SQLiteSyncDialect()
    await up({
      db: { run: (sql: SQL) => sqlite.exec(dialect.sqlToQuery(sql).sql) },
    } as unknown as Parameters<typeof up>[0])
    mocks.db.prepare.mockImplementation((query: string) => {
      const stmt = sqlite.prepare(query)
      let params: SQLInputValue[] = []
      return {
        bind(...values: SQLInputValue[]) {
          params = values
          return this
        },
        first: () => stmt.get(...params) ?? null,
        all: () => ({ results: stmt.all(...params) }),
      }
    })
    sqlite.exec(`
    INSERT INTO page_change_runs(release_id, deployment, source, started_at) VALUES
      ('r1','v1','deploy','2026-10-01T00:00:00.000Z'),('r2','v1','cms','2026-10-02T00:00:00.000Z'),
      ('r3','v1','mcp','2026-10-02T12:00:00.000Z'),('r4','v1','mcp','2026-10-02T16:00:00.000Z');
    INSERT INTO page_change_state(url,run_id,baseline,pending,priority,attempts,checked_at) VALUES
      ('https://noumi.ai/blog/a',4,0,0,0,0,'2026-10-02T16:00:00.000Z'),
      ('https://noumi.ai/',1,0,0,0,0,'2026-10-01T00:00:00.000Z'),
      ('https://noumi.ai/pricing',4,0,1,0,3,NULL);
    INSERT INTO page_change_logs(url,module,change_type,effective_at,source,changed_fields,content_hash,release_id) VALUES
      ('https://noumi.ai/resources?page=2','resources','new','2026-10-01T15:59:59.999Z','deploy','["title"]','internal','r1'),
      ('https://noumi.ai/blog/a','blog','new','2026-10-01T16:00:00.000Z','deploy','["body"]','internal','r1'),
      ('https://noumi.ai/blog/a','blog','updated','2026-10-02T00:00:00.000Z','cms','["title"]','internal','r2'),
      ('https://noumi.ai/blog/a','blog','updated','2026-10-02T15:59:59.999Z','mcp','["body","h1"]','internal','r3'),
      ('https://noumi.ai/blog/a','blog','updated','2026-10-02T16:00:00.000Z','mcp','["links"]','internal','r4');
    PRAGMA query_only = ON;
    `)
  })
  afterEach(() => {
    sqlite.close()
    vi.restoreAllMocks()
  })
  async function call(name: string, args: Record<string, unknown> = {}) {
    const response = await POST(toolCallRequest('page_changes_' + name, args))
    expect(response.status).toBe(200)
    const { result } = (await response.json()) as {
      result: {
        isError?: boolean
        content: { text: string }[]
        structuredContent: {
          totals: { events: number }
          groups: unknown[]
          items: unknown[]
          range: unknown
          coverage: unknown
          nextBeforeId: number | null
          tracked: boolean
        }
      }
    }
    expect(result.isError, result.content[0].text).not.toBe(true)
    return result.structuredContent
  }
  it('advertises the three read-only tools, requires read even for admins and rejects unassigned roles', async () => {
    const { result } = (await (await POST(toolsListRequest())).json()) as {
      result: { tools: unknown[] }
    }
    for (const name of ['page_changes_list', 'page_changes_stats', 'page_changes_history']) {
      expect(result.tools).toContainEqual(
        expect.objectContaining({
          name,
          annotations: expect.objectContaining({ readOnlyHint: true }),
        }),
      )
      mockKey(['ops', 'write', 'publish'])
      const denied = await POST(toolCallRequest(name, name.endsWith('history') ? { url: '/' } : {}))
      expect(await denied.text()).toContain('insufficient_mcp_scope')
    }
    mockKey(['read'], [])
    expect((await POST(toolCallRequest('page_changes_list', {}))).status).toBe(403)
    expect(mocks.db.prepare).not.toHaveBeenCalled()
  })
  it('counts multiple changes, unique URLs and inclusive China dates without double-counting across groups', async () => {
    const daily = await call('stats', { groupBy: 'day' })
    expect(daily.totals).toEqual({
      events: 5,
      newPages: 2,
      updates: 3,
      updatedPages: 1,
      changedPages: 2,
    })
    expect(daily.groups).toMatchObject([
      { groupKey: '2026-10-01', events: 1 },
      { groupKey: '2026-10-02', events: 3 },
      { groupKey: '2026-10-03', events: 1 },
    ])
    const report = await call('stats', { from: '2026-10-02', to: '2026-10-02' })
    expect(report.totals).toEqual({
      events: 3,
      newPages: 1,
      updates: 2,
      updatedPages: 1,
      changedPages: 1,
    })
    expect(report.groups).toMatchObject([{ groupKey: 'blog', events: 3 }])
    expect(report.coverage).toMatchObject({
      pendingPages: 1,
      failedPages: 1,
      trackingStartedAt: '2026-10-01T00:00:00.000Z',
    })
    const empty = await call('stats', { module: "blog' OR 1=1 --" })
    expect(empty.groups).toEqual([])
    expect(empty.totals.events).toBe(0)
  })
  it('resolves relative periods at Beijing midnight and groups by publication source', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-10-02T16:00:00Z'))
    const report = await call('stats', {
      period: 'yesterday',
      groupBy: 'source',
      changeType: 'updated',
    })
    expect(report.groups).toMatchObject([
      { groupKey: 'cms', events: 1 },
      { groupKey: 'mcp', events: 1 },
    ])
    expect((await call('stats', { period: 'today' })).totals.events).toBe(1)
    expect((await call('stats', { period: 'last7' })).range).toMatchObject({
      from: '2026-09-27',
      to: '2026-10-03',
    })
  })
  it('filters and pages events, exposing no private hashes or internal release metadata', async () => {
    const args = { module: 'blog', source: 'mcp', changeType: 'updated', limit: 1 }
    const first = await call('list', args)
    expect(first.nextBeforeId).toBe(5)
    const next = await call('list', { ...args, beforeId: first.nextBeforeId })
    expect(next.nextBeforeId).toBeNull()
    expect(next.items).toEqual([
      {
        id: 4,
        url: 'https://noumi.ai/blog/a',
        module: 'blog',
        source: 'mcp',
        changeType: 'updated',
        effectiveAt: '2026-10-02T15:59:59.999Z',
        changedFields: ['body', 'h1'],
      },
    ])
  })
  it('normalizes paths, keeps resource pagination and distinguishes baseline, pending and unknown pages', async () => {
    const page = await call('history', { url: 'https://noumi.ai/blog/a/?utm_source=x#top' })
    expect(page.items).toHaveLength(4)
    expect(page.tracked).toBe(true)
    expect((await call('history', { url: '/resources?utm_id=x&page=2' })).items).toHaveLength(1)
    expect(await call('history', { url: '/' })).toMatchObject({ tracked: true, items: [] })
    expect(await call('history', { url: '/missing' })).toMatchObject({
      tracked: false,
      items: [],
      pending: false,
    })
    expect(await call('history', { url: '/pricing' })).toMatchObject({
      tracked: false,
      pending: true,
    })
  })
  it('rejects invalid filters, foreign URLs and internal paths', async () => {
    for (const args of [
      { from: '2026-02-30' },
      { limit: 51 },
      { period: 'today', to: '2026-10-01' },
      { from: '2026-02-02', to: '2026-02-01' },
      { url: 'https://other.test/blog' },
      { url: '/api/mcp' },
      { url: '//example.test' },
      { url: '/blog?preview=1' },
    ]) {
      const response = await POST(
        toolCallRequest('url' in args ? 'page_changes_history' : 'page_changes_list', args),
      )
      expect(await response.json()).toMatchObject({ result: { isError: true } })
    }
  })
  it('does not return query details or an empty report on database errors', async () => {
    mocks.db.prepare.mockImplementationOnce(() => {
      throw new Error('sensitive SQL')
    })
    const result = await (await POST(toolCallRequest('page_changes_stats', {}))).text()
    expect(result).toContain('page_changes_unavailable')
    expect(result).not.toContain('sensitive SQL')
  })
})
