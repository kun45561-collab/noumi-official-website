import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const r2 = vi.hoisted(() => {
  const objects = new Map<string, string>()

  return {
    objects,
    bucket: {
      async delete(key: string): Promise<void> {
        objects.delete(key)
      },
      async get(key: string): Promise<null | { json: () => Promise<unknown> }> {
        const value = objects.get(key)

        return value == null ? null : { json: async () => JSON.parse(value) }
      },
      async put(key: string, value: string, options?: { onlyIf?: { etagDoesNotMatch?: string } }) {
        if (options?.onlyIf?.etagDoesNotMatch === '*' && objects.has(key)) return null
        objects.set(key, value)
        return { etag: 'test' }
      },
    },
  }
})

vi.mock('@opennextjs/cloudflare', () => ({
  getCloudflareContext: async () => ({
    env: { R2: r2.bucket },
    ctx: { waitUntil: vi.fn() },
  }),
}))

import {
  acquireOfficialSnapshotRefreshLock,
  releaseOfficialSnapshotRefreshLock,
  markOfficialSnapshotDirty,
  readGenerationDetails,
  readOfficialSnapshotGeneration,
} from '@/lib/site/official-snapshot-store'

import { withOfficialSnapshotCollectionHooks } from '@/lib/site/official-snapshot-hooks'

describe('official snapshot generation', () => {
  beforeEach(() => {
    r2.objects.clear()
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response()),
    )
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('keeps the source and public URL with the generation and ignores draft-only changes', async () => {
    const config = withOfficialSnapshotCollectionHooks({ slug: 'blog-posts', fields: [] })
    const hook = config.hooks.afterChange[0]
    const publish = (status: string, context = {}) =>
      hook({
        doc: { slug: 'article', _status: status },
        operation: 'update',
        context,
      } as Parameters<typeof hook>[0])
    await publish('draft')
    expect(await readGenerationDetails()).toBeNull()
    await publish('published', { pageChangeSource: 'mcp' })
    expect((await readGenerationDetails())?.publication).toEqual({
      source: 'mcp',
      paths: ['/blog/article', '/blog'],
    })
    await publish('published')
    expect((await readGenerationDetails())?.publication.source).toBe('cms')
  })

  it('allows just one refresh to own a new lock at a time', async () => {
    const locks = await Promise.all(['cms', 'mcp'].map(acquireOfficialSnapshotRefreshLock))
    expect(locks.sort()).toEqual([false, true])
    await releaseOfficialSnapshotRefreshLock()
    expect(await acquireOfficialSnapshotRefreshLock('retry')).toBe(true)
  })

  it('has no generation before any public write', async () => {
    expect(await readOfficialSnapshotGeneration()).toBeNull()
  })

  it('rotates the generation on every public write so HTML snapshots invalidate', async () => {
    await markOfficialSnapshotDirty({ reason: 'first-write' })
    const first = await readOfficialSnapshotGeneration()

    await markOfficialSnapshotDirty({ reason: 'second-write' })
    const second = await readOfficialSnapshotGeneration()

    expect(first).toBeTruthy()
    expect(second).toBeTruthy()
    expect(second).not.toBe(first)
  })
})
