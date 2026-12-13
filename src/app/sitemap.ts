import { getPublishedUseCaseLibrary, useCaseLibraryIndex as listCasePages } from '@/lib/site/usecase-library-cms'
import { resourceLastModified, resourcePaths } from '@/lib/site/free-library'
import { PRESALES_PLAYBOOK_PATH } from '@/lib/site/usecase-library-routes'
import type { MetadataRoute } from 'next'

import {
  getOfficialBlogPosts,
  getOfficialFeatureNavItems,
  getOfficialUseCaseNavItems,
} from '@/lib/site/official-cms'
import { OFFICIAL_SITE_URL } from '@/lib/site/official-site'
import { getPublishedComparisonPaths } from '@/lib/site/compare-cms'
import { buildPreferredAbsoluteUrl } from '@/lib/site/url'

/** sitemap 依赖运行时 CMS 数据 */
export const dynamic = 'force-dynamic'

/**
 * 自动生成站点 sitemap
 * @returns sitemap 条目
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [blogPosts, features, useCases, comparisons, library] = await Promise.all([
    getOfficialBlogPosts(),
    getOfficialFeatureNavItems({ includeFallback: false }),
    getOfficialUseCaseNavItems(),
    getPublishedComparisonPaths(),
    getPublishedUseCaseLibrary(),
  ])

  return [
    '',
    '/about',
    '/blog',
    '/compare',
    ...comparisons,
    '/contact',
    '/faqs',
    '/features',
    '/pricing',
    '/privacy',
    '/security',
    '/terms',
    ...blogPosts.map((post) => `/blog/${post.slug}`),
    ...features.map((feature) => feature.href),
    ...useCases.filter((page) => page.slug !== 'solutions-engineer').map((useCase) => `/use-cases/${useCase.slug}`),
  ].map((pathname): MetadataRoute.Sitemap[number] => ({
    url: buildPreferredAbsoluteUrl(pathname || '/', OFFICIAL_SITE_URL),
  })).concat([{
    url: buildPreferredAbsoluteUrl(PRESALES_PLAYBOOK_PATH, OFFICIAL_SITE_URL),
    lastModified: '2026-12-12',
  }]).concat([...resourcePaths, '/open-source-notices'].map((pathname) => ({
    url: buildPreferredAbsoluteUrl(pathname, OFFICIAL_SITE_URL),
    lastModified: resourceLastModified,
  }))).concat(listCasePages(library).map(({ path, updatedAt }) => ({
    url: buildPreferredAbsoluteUrl(path, OFFICIAL_SITE_URL),
    lastModified: updatedAt,
  })))
}
