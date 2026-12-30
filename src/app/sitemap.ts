import { getPluginsSitemapPaths } from '@/lib/site/plugins-catalog'
import { publishedUpdatesIndex } from '@/lib/site/whats-new-cms'
import { updatePath } from '@/lib/site/update-fields'
import { presalesRevisions } from '@/lib/site/presales-revisions'
import { FEATURE_HUB_UPDATED } from '@/lib/site/feature-hub'
import { FEATURE_TEMPLATE_UPDATED, isLegacyFeature } from '@/lib/site/legacy-feature'
import {
  getPublishedUseCaseLibrary,
  useCaseLibraryIndex as listCasePages,
} from '@/lib/site/usecase-library-cms'
import { libraryModifiedAt, resourcePaths } from '@/lib/site/free-library'
import { deliverablePaths } from '@/lib/site/usecase-deliverables'
import { PRESALES_PLAYBOOK_PATH } from '@/lib/site/usecase-library-routes'
import type { MetadataRoute } from 'next'

import {
  getOfficialBlogPosts,
  getOfficialFeatureNavItems,
  getOfficialUseCaseNavItems,
} from '@/lib/site/official-cms'
import { MEME_INDEX_PATHS } from '@/lib/site/meme-categories'
import { OFFICIAL_SITE_URL } from '@/lib/site/official-site'
import { comparisonSitemapRows } from '@/lib/site/compare-cms'
import { buildPreferredAbsoluteUrl } from '@/lib/site/url'

/** sitemap 依赖运行时 CMS 数据 */
export const dynamic = 'force-dynamic'

/**
 * 自动生成站点 sitemap
 * @returns sitemap 条目
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [blogPosts, features, useCases, comparisons, library, updates] = await Promise.all([
    getOfficialBlogPosts(),
    getOfficialFeatureNavItems({ includeFallback: false }),
    getOfficialUseCaseNavItems(),
    comparisonSitemapRows(),
    getPublishedUseCaseLibrary(),
    publishedUpdatesIndex(),
  ])

  // Dates track significant page/template revisions, never the request time.
  const revised = '2026-12-15T00:00:00.000Z'
  /** 统一 lastmod 为带时分秒的 ISO 8601，CMS 只给日期时补零点 */
  const toTimestamp = (date: string) =>
    /^\d{4}-\d{2}-\d{2}$/.test(date) ? date + 'T00:00:00.000Z' : date
  const entry = (path: string, lastModified?: string) => ({
    url: buildPreferredAbsoluteUrl(path, OFFICIAL_SITE_URL),
    lastModified: toTimestamp(lastModified ?? revised),
  })
  const latest = (date?: string, floor = revised) => {
    const candidate = date ? toTimestamp(date) : ''
    const base = toTimestamp(floor)
    return candidate > base ? candidate : base
  }
  // Business Analyst is served by the static prototype, independent of CMS navigation.
  const caseSlugs = new Set(['business-analyst', ...useCases.map(({ slug }) => slug)])
  caseSlugs.delete('solutions-engineer')

  return [
    entry('/', '2026-12-30'),
    entry('/faqs', '2026-12-30'),
    ...[
      '/about',
      '/compare',
      '/contact',
      '/links',
      '/pricing',
      '/privacy',
      '/security',
      '/terms',
    ].map((path) => entry(path, revised)),
    entry(PRESALES_PLAYBOOK_PATH, '2026-12-25'),
    entry(
      '/blog',
      blogPosts.reduce((date, post) => latest(post.updatedAt, date), revised),
    ),
    ...(updates.length ? [entry(updatePath, updates[0].updatedAt)] : []),
    ...updates.map(({ path, updatedAt }) => entry(path, updatedAt)),
    ...blogPosts.map((post) =>
      entry(
        '/blog/' + post.slug,
        post.updatedAt ||
          (/^\d{4}-\d{2}-\d{2}/.test(post.publishedAt || '') ? post.publishedAt : undefined),
      ),
    ),
    ...comparisons.map(({ path, updatedAt }) => entry(path, latest(updatedAt))),
    ...Array.from(caseSlugs, (slug) => entry('/use-cases/' + slug)),
    entry('/features', FEATURE_HUB_UPDATED),
    ...getPluginsSitemapPaths().map(({ path, lastModified }) => entry(path, lastModified)),
    ...features.map(({ href, updatedAt }) =>
      entry(
        href,
        isLegacyFeature(href.slice('/features/'.length))
          ? latest(updatedAt, FEATURE_TEMPLATE_UPDATED)
          : updatedAt,
      ),
    ),
    ...[...resourcePaths, '/open-source-notices'].map((path) =>
      entry(path, libraryModifiedAt(path)),
    ),
    ...MEME_INDEX_PATHS.map((path) => entry(path, '2026-12-24')),
    ...deliverablePaths.map((path) => entry(path, '2026-12-30')),
    ...listCasePages(library).map(({ path, updatedAt }) =>
      entry(path, presalesRevisions[path] ? latest(updatedAt, presalesRevisions[path]) : updatedAt),
    ),
  ]
}
