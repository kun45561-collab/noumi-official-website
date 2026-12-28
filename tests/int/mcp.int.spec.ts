// @vitest-environment node
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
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
  getCloudflareContext: async () => ({ env: {} }),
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
