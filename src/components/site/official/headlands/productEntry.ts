import { OFFICIAL_PRODUCT_AUTH_URL } from '@/lib/site/official-site'
import { getPluginAnalyticsContext, PLUGIN_APP_ORIGIN } from '@/lib/site/plugins-analytics'

const LEGACY_AUTH_URL = /^https:\/\/(?:www\.)?noumi\.ai\/auth\/?$/
const APP_AUTH_URL = `${PLUGIN_APP_ORIGIN}/auth`

export function isDefaultProductEntry(href: string) {
  return LEGACY_AUTH_URL.test(href) || /^\/auth\/?$/.test(href) || href === APP_AUTH_URL
}

export function pluginProductEntry(pathname: string | null | undefined, href: string) {
  if (!pathname || !isDefaultProductEntry(href)) return undefined
  const pagePath = pathname.replace(/\/+$/, '')
  const plugin = getPluginAnalyticsContext(pagePath)
  if (!plugin) return undefined

  const url = new URL(APP_AUTH_URL)
  url.searchParams.set('landing_page', pagePath)
  url.searchParams.set('first_touch_landing_page', pagePath)
  url.searchParams.set('content_cluster', plugin.content_cluster)
  url.searchParams.set('page_type', plugin.page_type)
  return url.toString()
}

// The legacy marketing /auth route redirects to the homepage. Keep custom destinations intact.
export function productEntry(pathname: string | undefined, href = OFFICIAL_PRODUCT_AUTH_URL) {
  if (pathname === '/' && isDefaultProductEntry(href)) {
    return APP_AUTH_URL
  }
  return pluginProductEntry(pathname, href) ?? href
}
