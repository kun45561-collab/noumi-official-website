import type { MigrateUpArgs } from '@payloadcms/db-d1-sqlite'
import type { UseCaseLibraryEntry } from '../payload-types'
import initialSeed from '../lib/site/usecase-library-seed.json'
import expandedSeed from '../lib/site/usecase-library-v2-seed.json'
import { withUseCaseLibraryMenu } from '../lib/site/usecase-library-menu'

type Editorial = Omit<UseCaseLibraryEntry, 'id' | 'updatedAt' | 'createdAt' | '_status'>
const previous = new Map<string, Partial<Editorial>>(initialSeed.map(row => [row.slug, row as Partial<Editorial>]))
const entries = expandedSeed as Editorial[]
const context = { skipOfficialSnapshot: true }

function applyDefaults(row: UseCaseLibraryEntry, before: Partial<Editorial> | undefined, after: Editorial) {
  const values: Record<string, unknown> = {}
  for (const key of Object.keys(after) as (keyof Editorial)[]) {
    if (key === 'slug' || row[key] === after[key]) continue
    // The original seed supplied category and order defaults outside its JSON.
    const managedOrder = key === 'displayOrder' && before && row.displayOrder ===
      (initialSeed.slice(8).findIndex(item => item.slug === after.slug) + 1) * 10
    if (row[key] == null || row[key] === before?.[key] || managedOrder) values[key] = after[key]
  }
  return values as Partial<Editorial>
}

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  for (const entry of entries) {
    const query = { collection: 'use-case-library-entries' as const, where: { slug: { equals: entry.slug } }, depth: 0, limit: 1, req }
    const current = (await payload.find({ ...query, draft: false })).docs[0]
    const latest = (await payload.find({ ...query, draft: true })).docs[0]
    if (!current && !latest) {
      await payload.create({ collection: query.collection, data: { ...entry, _status: 'published' }, context, draft: false, req })
      continue
    }
    if (current?._status !== 'published') continue
    const updates = applyDefaults(current, previous.get(entry.slug), entry)
    if (!Object.keys(updates).length) continue
    await payload.update({ collection: query.collection, id: current.id, data: { ...updates, _status: 'published' }, context, draft: false, req })
    if (latest?._status === 'draft') {
      const draftData = Object.fromEntries((Object.keys(entry) as (keyof Editorial)[]).map(key => [key, latest[key]]))
      await payload.update({ collection: query.collection, id: current.id, data: { ...draftData, ...applyDefaults(latest, previous.get(entry.slug), entry), _status: 'draft' }, context, draft: true, req })
    }
  }

  const published = await payload.findGlobal({ slug: 'menu-settings', draft: false, depth: 0, req })
  const draft = await payload.findGlobal({ slug: 'menu-settings', draft: true, depth: 0, req })
  if (published._status === 'published') {
    await payload.updateGlobal({ slug: 'menu-settings', data: { ...withUseCaseLibraryMenu(published), _status: 'published' }, context, req })
  }
  if (draft._status === 'draft') {
    await payload.updateGlobal({ slug: 'menu-settings', data: { ...withUseCaseLibraryMenu(draft), _status: 'draft' }, draft: true, context, req })
  }
}

// Content edited after the migration must survive application rollback.
export async function down(): Promise<void> {}
