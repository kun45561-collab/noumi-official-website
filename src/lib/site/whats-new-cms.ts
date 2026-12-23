import { cache } from 'react'
import { draftMode } from 'next/headers'
import { getSitePayloadClient } from './payload-client'
import { updatePath } from './update-fields'

export async function publishedUpdatesIndex() {
  const payload = await getSitePayloadClient()
  const { docs } = await payload.find({
    collection: 'whats-new',
    pagination: false,
    overrideAccess: false,
    depth: 0,
    where: { _status: { equals: 'published' } },
    select: { slug: true, updatedAt: true },
    sort: '-updatedAt',
  })
  return docs.map(({ slug, updatedAt }) => ({ path: updatePath + '/' + slug, updatedAt }))
}

export const getUpdates = cache(async () => {
  const payload = await getSitePayloadClient()
  const result = await payload.find({
    collection: 'whats-new',
    pagination: false,
    depth: 1,
    overrideAccess: false,
    where: { _status: { equals: 'published' } },
    sort: ['-releaseDate', '-id'],
    select: {
      title: true,
      slug: true,
      releaseDate: true,
      updateType: true,
      summary: true,
      previewKind: true,
      cover: true,
      coverAlt: true,
      cta: true,
      listUrl: true,
      buttonUrl: true,
      updatedAt: true,
    },
  })
  return result.docs
})
export type UpdateSummary = Awaited<ReturnType<typeof getUpdates>>[number]

// Only the detail route reads drafts, after the site's authenticated preview flow.
export const getUpdate = cache(async (slug: string) => {
  const draft = (await draftMode()).isEnabled
  const payload = await getSitePayloadClient()
  const result = await payload.find({
    collection: 'whats-new',
    limit: 1,
    depth: 1,
    ...(draft
      ? { draft: true, where: { slug: { equals: slug } } }
      : {
          overrideAccess: false,
          where: { slug: { equals: slug }, _status: { equals: 'published' } },
        }),
  })
  return result.docs[0]
})
