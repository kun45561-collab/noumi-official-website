import type { MigrateUpArgs } from '@payloadcms/db-d1-sqlite'
import type { UseCaseLibraryEntry } from '../payload-types'
import reviewed from '../lib/site/usecase-library-rfp-editorial.json'
import expanded from '../lib/site/usecase-library-v2-seed.json'

const slug = 'rfp-compliance-matrix'
const previous = expanded.find((entry) => entry.slug === slug)!
const keys = Object.keys(reviewed) as (keyof typeof reviewed)[]

function updateSeedFields(entry: UseCaseLibraryEntry) {
  return Object.fromEntries(
    keys
      .filter((key) => entry[key] == null || entry[key] === previous[key])
      .map((key) => [key, reviewed[key]]),
  ) as Partial<typeof reviewed>
}

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const collection = 'use-case-library-entries' as const
  const query = { collection, where: { slug: { equals: slug } }, depth: 0, limit: 1, req }
  const published = (await payload.find({ ...query, draft: false })).docs[0]
  if (published?._status !== 'published') return
  const updates = updateSeedFields(published)
  if (!Object.keys(updates).length) return
  const latest = (await payload.find({ ...query, draft: true })).docs[0]
  const context = { skipOfficialSnapshot: true }

  await payload.update({
    collection,
    id: published.id,
    data: { ...updates, _status: 'published' },
    context,
    draft: false,
    req,
  })
  if (latest?._status === 'draft') {
    const { id, createdAt, updatedAt, ...draft } = latest
    await payload.update({
      collection,
      id,
      data: { ...draft, ...updateSeedFields(latest), _status: 'draft' },
      context,
      draft: true,
      req,
    })
  }
}

// Leave published and draft editorial content intact on application rollback.
export async function down(): Promise<void> {}
