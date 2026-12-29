// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import defaults from '../../public/assets/home/headlands/models.json'

const mocks = vi.hoisted(() => ({
  env: { APP_ENV: 'local' } as Record<string, unknown>,
  payload: { auth: vi.fn(), findByID: vi.fn() },
  r2: { get: vi.fn(), put: vi.fn() },
}))
vi.mock('@/lib/site/payload-client', () => ({ getSitePayloadClient: async () => mocks.payload }))
vi.mock('@opennextjs/cloudflare', () => ({
  getCloudflareContext: async () => ({ env: { ...mocks.env, R2: mocks.r2 } }),
}))

import { GET, PUT } from '@/app/api/site/home-models/route'

const key = 'site-settings/home-models/local.json'
const version = 'default'
const models = { ...defaults, deepseek: ['Flash test'] }

function request(data: unknown, origin = 'https://noumi.test') {
  return new Request('https://noumi.test/api/site/home-models', {
    method: 'PUT',
    headers: { origin, 'content-type': 'application/json' },
    body: JSON.stringify(data),
  })
}

beforeEach(() => {
  vi.resetAllMocks()
  mocks.env = { APP_ENV: 'local' }
  mocks.payload.auth.mockResolvedValue({ user: { id: 3, collection: 'users', roles: ['admin'] } })
  mocks.payload.findByID.mockResolvedValue({ id: 3, roles: ['admin'] })
})

describe('Homepage model API', () => {
  it('uses the production key for the versioned production Worker without APP_ENV', async () => {
    mocks.env = {
      CF_VERSION_METADATA: { id: 'release' },
      OFFICIAL_SNAPSHOT_REFRESH_ORIGIN: 'https://noumi.ai',
    }
    mocks.r2.get.mockResolvedValueOnce(null)
    expect((await GET()).status).toBe(200)
    expect(mocks.r2.get).toHaveBeenCalledWith('site-settings/home-models/production.json')
    mocks.r2.put.mockResolvedValueOnce({ etag: 'saved' })
    expect((await PUT(request({ models, version }))).status).toBe(200)
    expect(mocks.r2.put).toHaveBeenCalledWith(
      'site-settings/home-models/production.json',
      JSON.stringify(models),
      expect.anything(),
    )
  })

  it('keeps staging separate even when version metadata is present', async () => {
    mocks.env = {
      APP_ENV: 'staging',
      CF_VERSION_METADATA: { id: 'preview' },
      OFFICIAL_SNAPSHOT_REFRESH_ORIGIN: 'https://noumi.ai',
    }
    mocks.r2.get.mockResolvedValueOnce(null)
    expect((await GET()).status).toBe(200)
    expect(mocks.r2.get).toHaveBeenCalledWith('site-settings/home-models/staging.json')
  })

  it('reads without a session and returns the saved list immediately after a write', async () => {
    mocks.r2.get.mockResolvedValueOnce(null)
    const baseline = await GET()
    expect(baseline.headers.get('Cache-Control')).toContain('no-store')
    expect(await baseline.json()).toEqual({ models: defaults, version })
    expect(mocks.payload.auth).not.toHaveBeenCalled()

    mocks.r2.put.mockResolvedValueOnce({ etag: 'v2' })
    const response = await PUT(request({ models, version }))
    expect(response.status).toBe(200)
    expect(mocks.r2.put).toHaveBeenCalledWith(
      key,
      JSON.stringify(models),
      expect.objectContaining({ onlyIf: { etagDoesNotMatch: '*' } }),
    )
    mocks.r2.get.mockResolvedValueOnce({ json: async () => models, etag: 'v2' })
    expect(await (await GET()).json()).toEqual({ models, version: 'v2' })
    mocks.r2.put.mockResolvedValueOnce(null)
    expect((await PUT(request({ models, version }))).status).toBe(409)
  })

  it('rejects anonymous, revoked, key and cross-site writes', async () => {
    mocks.payload.auth.mockResolvedValueOnce({ user: null })
    expect((await PUT(request({ models, version }))).status).toBe(401)
    mocks.payload.findByID.mockResolvedValueOnce({ roles: ['content-editor'] })
    expect((await PUT(request({ models, version }))).status).toBe(403)
    mocks.payload.auth.mockResolvedValueOnce({ user: { id: 3, collection: 'mcp-api-keys' } })
    expect((await PUT(request({ models, version }))).status).toBe(403)
    expect((await PUT(request({ models, version }, 'https://invalid.test'))).status).toBe(403)
    expect(mocks.r2.put).not.toHaveBeenCalled()
  })

  it('rejects unsupported fields, injection, repeated names and unconditional writes', async () => {
    for (const data of [
      { models },
      { models, version: '*' },
      { models: { ...models, secret: 'ignored' }, version },
      { models: { ...models, gpt: ['missing'] }, version },
      { models: { ...models, deepseek: ['<script>'] }, version },
      { models: { ...models, deepseek: ['test\nexample'] }, version },
      { models: { ...models, deepseek: [models.gpt[0].toLowerCase()] }, version },
    ])
      expect((await PUT(request(data))).status).toBe(400)
    expect(mocks.r2.put).not.toHaveBeenCalled()
  })

  it('does not overwrite a corrupted or unavailable store with bundled defaults', async () => {
    mocks.r2.get.mockResolvedValueOnce({ json: async () => ({}) })
    expect((await GET()).status).toBe(503)
    mocks.r2.get.mockRejectedValueOnce(new Error('offline'))
    expect((await GET()).status).toBe(503)
    expect(mocks.r2.put).not.toHaveBeenCalled()
  })
})
