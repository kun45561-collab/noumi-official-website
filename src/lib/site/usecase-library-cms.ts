import { cache } from 'react'
import { draftMode } from 'next/headers'
import type { UseCaseLibraryEntry } from '@/payload-types'
import { createOfficialSnapshotKey, readOfficialSnapshot } from './official-snapshot-store'
import { getSitePayloadClient } from './payload-client'
import { exampleBySlug, USECASE_EXAMPLES } from './usecase-library-examples'
import { libraryPath, USECASE_FILTERS } from './usecase-library-routes'

export const useCaseLibrarySnapshotKey = createOfficialSnapshotKey('use-case-library-v2')

export async function readPublishedUseCaseLibrary() {
  const payload = await getSitePayloadClient()
  const result = await payload.find({
    collection: 'use-case-library-entries',
    pagination: false,
    depth: 0,
    overrideAccess: false,
    draft: false,
  })
  return result.docs
}

export const getPublishedUseCaseLibrary = cache(
  async () =>
    (await readOfficialSnapshot<UseCaseLibraryEntry[]>(useCaseLibrarySnapshotKey)) ??
    readPublishedUseCaseLibrary(),
)

export const getUseCaseLibrary = cache(async (slug: string) => {
  const entries = await getPublishedUseCaseLibrary()
  if (!(await draftMode()).isEnabled) return entries
  const payload = await getSitePayloadClient()
  const { docs } = await payload.find({
    collection: 'use-case-library-entries',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 0,
    draft: true,
  })
  return docs[0] ? [...entries.filter((entry) => entry.slug !== slug), docs[0]] : entries
})

export function findUseCaseExample(slug: string) {
  return exampleBySlug(slug)
}

export function getPrimaryUseCaseCategory(entry: UseCaseLibraryEntry) {
  return entry.primaryCategory || findUseCaseExample(entry.slug)?.category
}

export function getCategoryExamples(entries: UseCaseLibraryEntry[], category: string) {
  return USECASE_EXAMPLES.flatMap<UseCaseLibraryEntry>(
    ({ slug }) => entries.find((entry) => entry.slug === slug) ?? [],
  )
    .filter((entry) => {
      const example = findUseCaseExample(entry.slug)
      const secondary =
        entry.secondaryCategory === undefined ? example?.alsoIn?.[0] : entry.secondaryCategory
      return (
        category === 'all' ||
        getPrimaryUseCaseCategory(entry) === category ||
        secondary === category
      )
    })
    .sort((left, right) => (left.displayOrder ?? Infinity) - (right.displayOrder ?? Infinity))
}

export function useCaseLibraryIndex(entries: UseCaseLibraryEntry[]) {
  return entries.flatMap((entry) => {
    const filter = USECASE_FILTERS.find(({ slug }) => slug === entry.slug)
    const cases = filter ? getCategoryExamples(entries, filter.slug) : []
    if (filter && cases.length === 0) return []
    return [
      {
        path: filter?.href ?? libraryPath(entry.slug),
        updatedAt: cases.reduce(
          (latest, item) => (item.updatedAt > latest ? item.updatedAt : latest),
          entry.updatedAt,
        ),
      },
    ]
  })
}

export function getUseCaseLibraryPaths(entries: UseCaseLibraryEntry[]) {
  return entries.map(({ slug }) => libraryPath(slug))
}
