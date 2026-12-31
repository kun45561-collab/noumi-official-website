import { describe, expect, it } from 'vitest'

import {
  collection,
  collectionPath,
  detailSchema,
  libraryMeta,
  listingSchema,
  orderResources,
  pathFor,
  resourceMeta,
  resources,
  scenarioResources,
  scenarios,
  type Collection,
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
      expect(r.skill?.zip || r.file || r.body || r.messages?.length).toBeTruthy()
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
      expect(
        scenarioResources(stage.slug)
          .filter((r) => r.stageHero)
          .map((r) => r.stageHero)
          .sort(),
      ).toEqual([1, 2, 3])
    }
    const descriptions = new Set<string>()
    for (const kind of Object.keys(collection) as Collection[]) {
      const def = collection[kind]
      const items = orderResources(resources.filter((r) => def.kinds.includes(r.kind)))
      const wall = items.filter((r) => (kind === 'all' ? r.hero : r.typeHero))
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
        const list = schema['@graph'].find(
          (n) => 'itemListElement' in n && n['@type'] === 'ItemList',
        )
        expect(list).toMatchObject({
          numberOfItems: end - start,
          itemListElement: items.slice(start, end).map((r, i) => ({
            position: i + 1,
            name: r.title,
            url: expect.stringContaining(pathFor(r.slug)),
          })),
        })
      }
      expect(libraryMeta(kind, { q: 'deck' }).robots).toMatchObject({ index: false, follow: true })
    }
  })

  it('supports separate SEO title and share card title with companion worked examples', () => {
    const apim = resources.find((r) => r.slug === 'azure-api-management-gateway-review-checklist')
    expect(apim).toBeDefined()
    expect(apim!.source?.by).toBe('Microsoft')
    expect(apim!.companion?.file).toBe(
      'azure-api-management-gateway-review-checklist/Noumi-Azure-APIM-Readiness-Review-Worked-Example.xlsx',
    )
    expect(apim!.companion?.format).toBe('XLSX')
    expect(apim!.companion?.items.length).toBeGreaterThanOrEqual(3)
    expect(apim!.pageLabels).toHaveLength(apim!.pages.length)

    const meta = resourceMeta(apim!)
    expect(meta.title).toBe('Azure API Management Checklist Template (Excel) — Noumi')
    expect(meta.openGraph?.title).toBe(
      'Azure API Management Checklist Template + Filled-In Example',
    )
    expect(meta.twitter?.title).toBe('Azure API Management Checklist Template + Filled-In Example')
    expect(String(meta.alternates?.canonical)).toMatch(
      /\/resources\/azure-api-management-gateway-review-checklist$/,
    )
    expect(String(meta.alternates?.canonical)).not.toContain('?')
  })

  it('keeps the proposal edition searchable, shareable and paired with real examples', () => {
    const edition = resources.filter((r) => r.edition)
    expect(edition).toHaveLength(186)
    expect(edition.filter((r) => r.edition?.batch === 'proposal-01')).toHaveLength(106)
    expect(edition.filter((r) => r.edition?.batch === 'delivery-dec')).toHaveLength(80)
    for (const r of edition) {
      expect(r.shareParam).toBe('share_link')
      expect(r.shareTitle).toBeTruthy()
      expect(r.faq.length).toBeGreaterThan(0)
      expect(r.pageLabels).toHaveLength(r.pages.length)
      const graph = detailSchema(r)['@graph']
      expect(graph).toContainEqual(expect.objectContaining({ '@type': 'HowTo' }))
      if (r.format === 'Email') {
        expect(r.slug).toBe('vendor-escalation-email-template')
        expect(r.messages).toHaveLength(3)
        expect(r.file).toBeNull()
        expect(r.companion).toBeUndefined()
        expect(r.emailExample?.summary).toBeTruthy()
        for (const letter of r.messages!) {
          expect(letter.trigger).toBeTruthy()
          for (const variant of [letter.template, letter.example]) {
            expect(variant.subject).toBeTruthy()
            expect(variant.body).toBeTruthy()
          }
        }
      } else if (r.skill) {
        expect(r.skill.zip).toBeTruthy()
        expect(r.skill.outputs.length).toBeGreaterThan(0)
      } else {
        expect(r.companion?.file).toBeTruthy()
        expect(graph).toContainEqual(
          expect.objectContaining({
            '@type': 'DigitalDocument',
            author: { '@type': 'Organization', name: 'Noumi' },
            encoding: expect.objectContaining({
              contentUrl: expect.stringContaining(r.companion!.file),
            }),
          }),
        )
      }
    }
  })

  it('covers the original 36 third-party templates/guides with worked examples and all 76 third-party skills with SEO/GEO + share tracking', () => {
    const original = resources.filter((r) => !r.edition)
    const tpTemplates = original.filter((r) => r.source && r.kind !== 'skill')
    const tpSkills = original.filter((r) => r.source && r.kind === 'skill')
    const noumiTemplates = original.filter((r) => !r.source)

    expect(tpTemplates).toHaveLength(36)
    expect(tpSkills).toHaveLength(76)
    expect(noumiTemplates).toHaveLength(55)

    for (const r of tpTemplates) {
      expect(r.companion, `missing companion on ${r.slug}`).toBeDefined()
      expect(r.companion!.items.length).toBeGreaterThanOrEqual(3)
      expect(r.shareTitle, `missing shareTitle on ${r.slug}`).toBeTruthy()
      expect(r.shareParam).toBe('share_link')
      expect(r.pageLabels).toHaveLength(r.pages.length)
      const graph = detailSchema(r)['@graph']
      expect(graph).toContainEqual(expect.objectContaining({ '@type': 'HowTo' }))
      expect(graph).toContainEqual(
        expect.objectContaining({
          '@type': 'DigitalDocument',
          author: { '@type': 'Organization', name: 'Noumi' },
        }),
      )
    }

    for (const r of tpSkills) {
      expect(r.shareParam).toBe('share_link')
      expect(r.shareTitle, `missing shareTitle on ${r.slug}`).toBeTruthy()
      expect(r.faq.length).toBeGreaterThanOrEqual(3)
      expect(detailSchema(r)['@graph']).toContainEqual(
        expect.objectContaining({ '@type': 'HowTo' }),
      )
    }

    for (const r of noumiTemplates) {
      expect(r.shareParam).toBeUndefined()
      if (r.slug === 'deal-desk-approval-request-template') {
        expect(r.companion?.file).toMatch(/deal-desk-approval-request-example[.]docx$/)
        expect(detailSchema(r)['@graph']).toContainEqual(
          expect.objectContaining({
            '@type': 'DigitalDocument',
            url: expect.stringMatching(/#worked-example$/),
          }),
        )
      } else {
        expect(r.companion).toBeUndefined()
      }
    }
  })
})
