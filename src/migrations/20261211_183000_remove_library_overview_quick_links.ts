import type { MigrateUpArgs } from '@payloadcms/db-d1-sqlite'

const overviewLinks = [
  '[Explore the RFP compliance matrix](/use-cases-library/rfp-compliance-matrix)',
  '[Inspect the three architecture views](/use-cases-library/ai-architecture-diagram-generator)',
  '[Follow the Presales Playbook](/use-cases)',
]

function removeOverviewLinks(body: string) {
  const suffix = '\n\n' + overviewLinks.join(' · ')
  const trimmed = body.trimEnd()
  return trimmed.endsWith(suffix) ? trimmed.slice(0, -suffix.length) : body
}

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const collection = 'use-case-library-entries' as const
  const query = { collection, where: { slug: { equals: 'all' } }, limit: 1, depth: 0, req }
  const published = (await payload.find({ ...query, draft: false })).docs[0]
  if (published?._status !== 'published' || !published.body) return
  const body = removeOverviewLinks(published.body)
  const latest = (await payload.find({ ...query, draft: true })).docs[0]
  const context = { skipOfficialSnapshot: true }

  if (body !== published.body) {
    await payload.update({
      collection,
      id: published.id,
      data: { body, _status: 'published' },
      context,
      draft: false,
      req,
    })
  }

  if (latest?._status === 'draft') {
    const { id, createdAt, updatedAt, ...draft } = latest
    const draftBody = draft.body ? removeOverviewLinks(draft.body) : draft.body
    if (body !== published.body || draftBody !== draft.body) {
      await payload.update({
        collection,
        id,
        data: { ...draft, body: draftBody, _status: 'draft' },
        context,
        draft: true,
        req,
      })
    }
  }
}

// Keep the cleaned editorial copy if the application is rolled back.
export async function down(): Promise<void> {}
