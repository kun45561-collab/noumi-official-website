import { describe, expect, it, vi } from 'vitest'

import { generateMetadata } from '@/app/(frontend)/use-cases-library/files/[slug]/page'
import sitemap from '@/app/sitemap'
import { getMemesMetadata } from '@/components/site/memes/MemesPage'
import { MEME_CATEGORIES, memeCategoryPath } from '@/lib/site/meme-categories'
import { getOfficialUseCaseNavItems } from '@/lib/site/official-cms'
import { OFFICIAL_SITE_URL } from '@/lib/site/official-site'
import { deliverablePaths } from '@/lib/site/usecase-deliverables'

vi.mock('@/lib/site/official-cms', () => ({
  getOfficialBlogPosts: async () => [] as never[],
  getOfficialFeatureNavItems: async () => [] as never[],
  getOfficialUseCaseNavItems: vi.fn(async () => [] as never[]),
}))
vi.mock('@/lib/site/compare-cms', () => ({ comparisonSitemapRows: async () => [] as never[] }))
vi.mock('@/lib/site/usecase-library-cms', () => ({
  getPublishedUseCaseLibrary: async () => ({}),
  useCaseLibraryIndex: () => [] as never[],
}))
vi.mock('@/lib/site/whats-new-cms', () => ({ publishedUpdatesIndex: async () => [] as never[] }))

const absolute = (path: string) => new URL(path, OFFICIAL_SITE_URL).href

describe('Public collections and case files', () => {
  it('lists each public page once, including the static case outside CMS navigation', async () => {
    const paths = [
      ...MEME_CATEGORIES.map(memeCategoryPath),
      ...deliverablePaths,
      '/use-cases/business-analyst',
    ]
    const urls = (await sitemap()).map(({ url }) => url)
    for (const path of paths) expect(urls.filter((url) => url === absolute(path))).toHaveLength(1)
    expect(urls.some((url) => new URL(url).searchParams.has('q'))).toBe(false)
    expect(urls).not.toContain(absolute('/plugins/integrations/lark-cli'))
    expect(urls).not.toContain(absolute('/plugins/integrations/lark-im'))
  })

  it('deduplicates the static case and skips the retired redirect when CMS data overlaps', async () => {
    vi.mocked(getOfficialUseCaseNavItems).mockResolvedValueOnce(
      ['business-analyst', 'journalist', 'solutions-engineer'].map((slug) => ({
        slug,
        label: slug,
        title: slug,
      })),
    )
    const cases = (await sitemap())
      .map(({ url }) => url)
      .filter((url) => url.includes('/use-cases/'))
    expect(cases.sort()).toEqual(
      ['business-analyst', 'journalist'].map((slug) => absolute('/use-cases/' + slug)),
    )
  })

  it.each(MEME_CATEGORIES)('indexes $key but excludes search results', (category) => {
    const canonical = absolute(memeCategoryPath(category))
    expect(getMemesMetadata(category, {})).toMatchObject({
      alternates: { canonical },
      robots: { index: true, follow: true },
    })
    expect(getMemesMetadata(category, { q: 'review' })).toMatchObject({
      alternates: { canonical },
      robots: { index: false, follow: true },
    })
  })

  it.each(deliverablePaths)(
    'indexes the HTML file list at %s with its own canonical',
    async (path) => {
      const params = Promise.resolve({ slug: path.split('/').pop()! })
      expect(await generateMetadata({ params })).toMatchObject({
        alternates: { canonical: absolute(path) },
        openGraph: { url: absolute(path) },
        robots: { index: true, follow: true },
      })
    },
  )

  it('does not generate metadata for an unknown case file list', async () => {
    await expect(
      generateMetadata({ params: Promise.resolve({ slug: 'unknown' }) }),
    ).rejects.toThrow()
  })
})
