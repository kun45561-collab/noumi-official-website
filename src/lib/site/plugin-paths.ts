import { getCanonicalRedirectPath } from './url'
import catalog from './plugins-catalog.json'

import { getPluginDetailPath, PLUGINS_PATH } from './plugin-navigation'
export { getPluginDetailPath, PLUGINS_PATH } from './plugin-navigation'

export function getLegacyPluginRedirectPath(pathname: string): string | null {
  const slug = /^\/plugins\/([a-z0-9-]+)$/.exec(pathname)?.[1]
  if (!slug) return null
  if (slug === 'mermaid-diagrams') return `${PLUGINS_PATH}/mcp`

  const item = catalog.items.find((entry) => entry.slug === slug)
  return item ? getPluginDetailPath(item) : null
}

const CATEGORY_PATHS = new Set(catalog.items.map(({ category }) => `${PLUGINS_PATH}/${category}`))
const DETAIL_PATHS = new Set(catalog.items.map(getPluginDetailPath))

export function getPluginPathRedirect(pathname: string): string | null {
  const lowercase = pathname.toLowerCase()
  const legacyDetail = getLegacyPluginRedirectPath(lowercase)
  if (legacyDetail) return legacyDetail

  const existingPath =
    lowercase === PLUGINS_PATH || CATEGORY_PATHS.has(lowercase) || DETAIL_PATHS.has(lowercase)
  return existingPath && pathname !== lowercase ? lowercase : null
}

export function getLegacyPluginCategoryRedirect(url: URL): URL | null {
  if (url.pathname.replace(/\/+$/, '').toLowerCase() !== PLUGINS_PATH) return null

  const category = url.searchParams.get('category')?.trim().toLowerCase()
  const pathname = `${PLUGINS_PATH}/${category}`
  if (!CATEGORY_PATHS.has(pathname)) return null

  const target = new URL(url)
  const query = target.searchParams
  query.delete('category')
  query.delete('scenario')
  const workflow = url.searchParams.get('workflow') || url.searchParams.get('scenario')
  if (workflow) query.set('workflow', workflow)
  target.pathname = pathname
  return target
}

export function getCanonicalRedirectUrl(url: URL, method: string): URL | null {
  if (method !== 'GET' && method !== 'HEAD') return null
  const { pathname } = url
  let destination: string | null = null
  if (/^\/plugins(?:\/|$)/i.test(pathname)) {
    const legacy = getLegacyPluginCategoryRedirect(url)
    if (legacy) return legacy
    destination = getPluginPathRedirect(pathname.replace(/\/+$/, ''))
  }
  destination ??= getCanonicalRedirectPath({ method, pathname })
  if (!destination) return null
  const target = new URL(url)
  target.pathname = destination
  return target
}
