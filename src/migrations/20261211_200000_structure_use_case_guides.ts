import type { MigrateUpArgs } from '@payloadcms/db-d1-sqlite'
import previousGuides from '../lib/site/usecase-library-capability-guides.json'
import structuredGuides from '../lib/site/usecase-library-structured-guides.json'

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const collection = 'use-case-library-entries' as const
  const context = { skipOfficialSnapshot: true }

  for (const [slug, body] of Object.entries(structuredGuides)) {
    const previous = previousGuides[slug as keyof typeof previousGuides]
    const alternate = previous.replace('a PostgreSQL schema export', 'a connected PostgreSQL schema')
    const query = { collection, where: { slug: { equals: slug } }, limit: 1, depth: 0, req }
    const published = (await payload.find({ ...query, draft: false })).docs[0]
    if (published?._status !== 'published' || ![previous, alternate].includes(published.body ?? '')) {
      continue
    }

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
      // Publishing the default guide must preserve unfinished CMS edits.
      const { id, createdAt, updatedAt, ...draft } = latest
      await payload.update({
        collection,
        id,
        data: {
          ...draft,
          body: draft.body === published.body ? body : draft.body,
          _status: 'draft',
        },
        context,
        draft: true,
        req,
      })
    }
  }
}

// Keep published content and subsequent editorial changes on rollback.
export async function down(): Promise<void> {}
