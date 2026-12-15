import { beforeEach, describe, expect, it, vi } from 'vitest'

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
      async put(key: string, value: string): Promise<void> {
        objects.set(key, value)
      },
    },
  }
})

vi.mock('@opennextjs/cloudflare', () => ({
  getCloudflareContext: async () => ({ env: { R2: r2.bucket } }),
}))

import {
  markOfficialSnapshotDirty,
  readOfficialSnapshotGeneration,
} from '@/lib/site/official-snapshot-store'

describe('official snapshot generation', () => {
  beforeEach(() => r2.objects.clear())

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
