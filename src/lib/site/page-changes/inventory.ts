import { resourcePaths } from '../free-library'
import { MEME_CATEGORIES, memeCategoryPath } from '../meme-categories'
import catalog from '../plugins-catalog.json'
import { getPluginDetailPath, PLUGIN_CATEGORIES, PLUGINS_PATH } from '../plugin-navigation'
import { deliverablePaths } from '../usecase-deliverables'
import { PRESALES_PLAYBOOK_PATH } from '../usecase-library-routes'

// Reuse the sitemap catalogues without treating their lastmod values as publication dates.
// The ledger also includes unlisted plugins that stay out of the sitemap.
export function publicRoutes(snapshotRoutes: string[]) {
  return [
    ...snapshotRoutes,
    '/security',
    '/use-cases/business-analyst',
    '/open-source-notices',
    PRESALES_PLAYBOOK_PATH,
    PLUGINS_PATH,
    ...PLUGIN_CATEGORIES.map((p) => p.path),
    ...catalog.items.map(getPluginDetailPath),
    ...resourcePaths,
    ...MEME_CATEGORIES.map(memeCategoryPath),
    ...deliverablePaths,
  ]
}
