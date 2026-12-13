import type { MigrateUpArgs } from '@payloadcms/db-d1-sqlite'
import revisedBodies from '../lib/site/usecase-library-editorial.json'
import rfpHeading from '../lib/site/usecase-library-rfp-heading.json'
import expandedSeed from '../lib/site/usecase-library-v2-seed.json'

const previousBodies = new Map(expandedSeed.map(({ slug, body }) => [slug, body]))
previousBodies.set('rfp-compliance-matrix', rfpHeading.body)

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const collection = 'use-case-library-entries' as const
  const context = { skipOfficialSnapshot: true }

  for (const [slug, body] of Object.entries(revisedBodies)) {
    const previousBody = previousBodies.get(slug)
    const query = { collection, where: { slug: { equals: slug } }, limit: 1, depth: 0, req }
    const published = (await payload.find({ ...query, draft: false })).docs[0]
    if (published?._status !== 'published' || published.body !== previousBody) continue

    const latest = (await payload.find({ ...query, draft: true })).docs[0]
    await payload.update({
      collection,
      id: published.id,
      data: { body, _status: 'published' },
      context,
      draft: false,
      req,
    })

    if (latest?._status === 'draft') {
      // Re-publishing the default copy must preserve any unfinished CMS edits.
      const { id, createdAt, updatedAt, ...draft } = latest
      await payload.update({
        collection,
        id,
        data: { ...draft, body: draft.body === previousBody ? body : draft.body, _status: 'draft' },
        context,
        draft: true,
        req,
      })
    }
  }
}

// Preserve editorial changes on application rollback.
export async function down(): Promise<void> {}
