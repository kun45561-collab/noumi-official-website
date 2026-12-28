import { describe, expect, it } from 'vitest'
import { renamedResources, resourceSlug, resolveResourceQuery } from '@/lib/site/free-library-slugs'
import { prepareResourceSlugs } from '../../tooling/free-library-slugs'
import { detailSchema, libraryModifiedAt, pathFor, resources } from '@/lib/site/free-library'

describe('Free Library URLs', () => {
  it.each(["GitLab's", 'GitLab’s', 'GITLAB’S'])('normalizes %s before separators', (owner) => {
    expect(resourceSlug(owner + ' Audit Event Streaming Migration Proposal')).toBe(
      'gitlab-audit-event-streaming-migration-proposal',
    )
    expect(resourceSlug(owner + ' Decision to Index Code on Demand')).toBe(
      'gitlab-decision-to-index-code-on-demand',
    )
  })

  it('handles multiple owners and leaves standalone letters and abbreviations intact', () => {
    expect(resourceSlug("Buyer’s RFP & Vendor's SSO")).toBe('buyer-rfp-vendor-sso')
    expect(resourceSlug("Teams' S curve")).toBe('teams-s-curve')
    expect(resourceSlug("O'Reilly's API")).toBe('o-reilly-api')
  })

  it('creates missing slugs and respects an editorial path independent of its H1', () => {
    const rows = prepareResourceSlugs([
      { title: 'Client’s quote' },
      { title: 'Software Pilot Approval Brief', slug: 'software-pilot-approval-brief' },
    ])
    expect(rows.map((row) => row.slug)).toEqual(['client-quote', 'software-pilot-approval-brief'])
    expect(() => prepareResourceSlugs([{ title: '!!!' }])).toThrow(/Invalid/)
    expect(() =>
      prepareResourceSlugs([{ title: 'Client’s quote' }, { title: 'Client quote' }]),
    ).toThrow(/Duplicate/)
    expect(() => prepareResourceSlugs([{ title: "Team's budget", slug: 'team-s-budget' }])).toThrow(
      /possessive/,
    )
  })

  it('keeps sitemap and structured revision dates consistent without changing publication dates', () => {
    const targets = new Set(Object.values(renamedResources))
    for (const item of resources) {
      const date = libraryModifiedAt(pathFor(item.slug))
      const graph = detailSchema(item)['@graph']
      // These three editorial pages deliberately omit the modification date in JSON-LD.
      if (
        [
          'deal-desk-approval-request-template',
          'it-request-for-quotation-pricing-schedule',
          'rfp-bid-no-bid',
        ].includes(item.slug)
      ) {
        expect(graph.filter((node) => 'dateModified' in node)).toHaveLength(0)
        continue
      }
      for (const suffix of ['#webpage', '#resource']) {
        expect(graph).toContainEqual(
          expect.objectContaining({
            '@id': expect.stringMatching(suffix + '$'),
            dateModified: date,
          }),
        )
      }
      if (targets.has(item.slug)) {
        expect(item.edition?.published).toBe('2026-12-26')
        expect(date).toBe('2026-12-28')
      }
    }
  })

  it('resolves retired paths and filenames to exactly one published entry', () => {
    const slugs = new Set(resources.map((row) => row.slug))
    for (const [old, current] of Object.entries(renamedResources)) {
      expect(slugs.has(old)).toBe(false)
      expect(slugs.has(current)).toBe(true)
      expect(resolveResourceQuery(old + '.pdf')).toBe(current + '.pdf')
    }
  })
})
