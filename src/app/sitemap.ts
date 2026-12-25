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
import { resourceLastModified, resourcePaths } from '@/lib/site/free-library'
import { PRESALES_PLAYBOOK_PATH } from '@/lib/site/usecase-library-routes'
import type { MetadataRoute } from 'next'

import {
  getOfficialBlogPosts,
  getOfficialFeatureNavItems,
  getOfficialUseCaseNavItems,
} from '@/lib/site/official-cms'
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
  const resourceUpdates: Partial<Record<string, string>> = {
    ...presalesRevisions,
    '/resources/templates': '2026-12-18',
    '/resources/demo-storytelling': '2026-12-18',
    '/resources/sales-demo-environment-checklist': '2026-12-18',
  }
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
  return [
    ...[
      '/',
      '/about',
      '/compare',
      '/contact',
      '/faqs',
      '/links',
      '/pricing',
      '/privacy',
      '/security',
      '/terms',
      PRESALES_PLAYBOOK_PATH,
    ].map((path) => entry(path, revised)),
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
    ...useCases
      .filter((page) => page.slug !== 'solutions-engineer')
      .map((page) =>
        entry('/use-cases/' + page.slug, page.slug === 'journalist' ? revised : undefined),
      ),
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
      entry(path, resourceUpdates[path] ?? resourceLastModified),
    ),
    ...listCasePages(library).map(({ path, updatedAt }) =>
      entry(path, presalesRevisions[path] ? latest(updatedAt, presalesRevisions[path]) : updatedAt),
    ),
  ]
}
