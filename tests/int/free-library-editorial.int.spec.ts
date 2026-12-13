import { describe, expect, it } from 'vitest'

import {
  collection, collectionPath, detailSchema, libraryMeta, listingSchema, pathFor,
  resources, scenarioResources, scenarios, type Collection,
} from '@/lib/site/free-library'
import { resourcePage } from '@/lib/site/free-library-pagination'

describe('Free Library public catalogue', () => {
  it('links the original downloads, real preview pages and distinct editorial metadata', () => {
    const slugs = new Set(resources.map((r) => r.slug))
    expect(slugs.size).toBe(resources.length)
    for (const field of ['metaTitle', 'metaDescription', 'title'] as const) {
      expect(new Set(resources.map((r) => r[field])).size).toBe(slugs.size)
    }
    for (const r of resources) {
      expect(r.metaTitle.length).toBeGreaterThanOrEqual(40)
      expect(r.metaTitle.length).toBeLessThanOrEqual(60)
      expect(r.metaDescription.length).toBeGreaterThanOrEqual(120)
      expect(r.metaDescription.length).toBeLessThanOrEqual(160)
      expect(r.coverAlt.trim()).toBeTruthy()
      expect(r.pageAlts).toHaveLength(r.pages.length)
      expect(r.pageSizes).toHaveLength(r.pages.length)
      expect(r.pageSizes.every(([w, h]) => w > 0 && h > 0)).toBe(true)
      if (r.pageFiles) expect(r.pageFiles).toHaveLength(r.pages.length)
      expect(r.skill?.zip || r.file || r.body).toBeTruthy()
      expect(detailSchema(r)['@graph']).toContainEqual(
        expect.objectContaining({ '@type': 'WebPage', name: r.title }),
      )
      for (const slug of [r.next[1], ...r.related]) {
        expect(slug).not.toBe(r.slug)
        expect(slugs.has(slug)).toBe(true)
      }
    }
  })

  it('matches each wall and each numbered page to its own collection', () => {
    for (const stage of scenarios) {
      expect(scenarioResources(stage.slug).filter((r) => r.stageHero).map((r) => r.stageHero).sort()).toEqual([1, 2, 3])
    }
    const descriptions = new Set<string>()
    for (const kind of Object.keys(collection) as Collection[]) {
      const def = collection[kind]
      const items = resources.filter((r) => def.kinds.includes(r.kind))
      const wall = items.filter((r) => kind === 'all' ? r.hero : r.typeHero)
      expect(wall).toHaveLength(8)
      expect(new Set(wall.map((r) => r.stage)).size).toBeGreaterThanOrEqual(6)
      const { pages } = resourcePage(null, items.length)
      for (let index = 1; index <= pages; index++) {
        const page = String(index)
        const path = collectionPath(kind, { page })
        expect(path).toBe(def.path + (index === 1 ? '' : '?page=' + page))
        const meta = libraryMeta(kind, { page })
        const description = String(meta.description)
        expect(descriptions.has(description)).toBe(false)
        descriptions.add(description)
        if (index === 1) continue
        const { start, end } = resourcePage(page, items.length)
        const schema = listingSchema(kind, { page })
        const list = schema['@graph'].find((n) => 'itemListElement' in n && n['@type'] === 'ItemList')
        expect(list).toMatchObject({
          numberOfItems: end - start,
          itemListElement: items.slice(start, end).map((r, i) => ({
            position: i + 1, name: r.title, url: expect.stringContaining(pathFor(r.slug)),
          })),
        })
      }
      expect(libraryMeta(kind, { q: 'deck' }).robots).toMatchObject({ index: false, follow: true })
    }
  })
})
