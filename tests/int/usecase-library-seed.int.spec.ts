// @vitest-environment node
import type { MigrateUpArgs } from '@payloadcms/db-d1-sqlite'
import { describe, expect, it } from 'vitest'
import expandedSeed from '@/lib/site/usecase-library-v2-seed.json'
import { up as initialize } from '@/migrations/20261210_150000_use_case_library'
import { up as expand } from '@/migrations/20261210_200000_expand_case_library'
import type { UseCaseLibraryEntry } from '@/payload-types'

// Reproduce the persisted rows seen by the next migration without a shared CMS.
async function initialLibrary() {
  const rows = new Map<string, UseCaseLibraryEntry>()
  const args = {
    db: { run: async () => {}, all: async (): Promise<{ name: string }[]> => [] },
    payload: {
      findGlobal: async () => ({}),
      find: async ({ where }: { where: { slug: { equals: string } } }) => {
        const row = rows.get(where.slug.equals)
        return { docs: row ? [row] : [] }
      },
      create: async ({ data }: { data: UseCaseLibraryEntry }) => {
        rows.set(data.slug, { ...data, id: rows.size + 1 })
      },
      update: async ({ id, data }: { id: number; data: Partial<UseCaseLibraryEntry> }) => {
        const row = [...rows.values()].find((item) => item.id === id)
        if (!row) throw new Error('Missing case ' + id)
        Object.assign(row, data)
      },
    },
  } as unknown as MigrateUpArgs
  await initialize(args)
  return { rows, args }
}

describe('Use Cases Library migration order', () => {
  it('matches every published card position in the expanded catalog on a fresh install', async () => {
    const { rows, args } = await initialLibrary()
    await expand(args)
    const cards = expandedSeed.filter((row) => row.cardTitle)
    expect(cards).toHaveLength(28)
    for (const { slug, displayOrder } of cards) {
      expect(rows.get(slug), slug).toMatchObject({ displayOrder, _status: 'published' })
    }
  })

  it('keeps the order set by an editor between the two migrations', async () => {
    const { rows, args } = await initialLibrary()
    const proposal = rows.get('solution-proposal')!
    proposal.displayOrder = 60
    await expand(args)
    expect(rows.get(proposal.slug)?.displayOrder).toBe(60)
  })
})
