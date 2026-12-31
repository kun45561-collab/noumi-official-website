import type { MigrateUpArgs } from '@payloadcms/db-d1-sqlite'
import type { UseCaseLibraryEntry } from '../payload-types'
import entries from '../lib/site/usecase-library-review-seed.json'

type NewEntry = Omit<UseCaseLibraryEntry, 'id' | 'updatedAt' | 'createdAt' | '_status'>

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  for (const entry of entries as NewEntry[]) {
    const query = {
      collection: 'use-case-library-entries' as const,
      where: { slug: { equals: entry.slug } },
      limit: 1,
      depth: 0,
      req,
    }
    // Never replace a saved row, publish an editor's draft, or renumber existing cards.
    if ((await payload.find({ ...query, draft: false })).docs.length) continue
    if ((await payload.find({ ...query, draft: true })).docs.length) continue
    await payload.create({
      collection: query.collection,
      data: { ...entry, _status: 'published' },
      draft: false,
      context: { skipOfficialSnapshot: true },
      req,
    })
  }
}

// Preserve subsequent edits on rollback.
export async function down(): Promise<void> {}
