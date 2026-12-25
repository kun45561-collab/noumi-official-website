const PLUGIN_PAGE_PATH =
  /^\/plugins(?:\/(packages|skills|connectors|mcp|integrations)(?:\/([a-z0-9][a-z0-9-]{0,95}))?)?$/

export const PLUGIN_APP_ORIGIN = 'https://app.noumi.ai'
export const PLUGIN_COPY_COMPLETED_EVENT = 'noumi:plugins:copy-completed'

export type PluginCopyKind = 'example_prompt' | 'demo_prompt' | 'draft' | 'demo_output'

export function getPluginAnalyticsContext(path: string) {
  const match = PLUGIN_PAGE_PATH.exec(path)
  if (!match) return undefined
  const [, category, slug] = match
  return {
    content_cluster: `plugins_${category || 'all'}`,
    page_type: slug ? 'plugins_detail' : category ? 'plugins_category' : 'plugins_hub',
  }
}

// Keep the tracker independent of the plugin catalogue and never forward search text.
export function stripPluginSearch(value: unknown, origin: string) {
  if (typeof value !== 'string' || !value.includes('/plugins') || !value.includes('?')) return value
  try {
    const url = new URL(value, origin)
    const path = url.pathname.replace(/\/+$/, '')
    if (url.origin !== origin || !getPluginAnalyticsContext(path) || !url.searchParams.has('q')) {
      return value
    }
    url.searchParams.delete('q')
    return value.startsWith('/') ? url.pathname + url.search + url.hash : url.href
  } catch {
    return value
  }
}

export function getPluginInteraction(target: Element, pagePath: string, origin: string) {
  if (target.closest('[disabled], [aria-disabled="true"]')) return
  const control = target.closest<HTMLElement>('[data-plugin-action]')
  if (control) {
    const { pluginAction, pluginValue } = control.dataset
    if (!pluginAction) return
    return {
      action: pluginAction,
      ...(pluginValue && { asset_id: pluginValue }),
    }
  }

  const summary = target.closest('summary')
  if (summary?.closest('main[data-plugins-page]')) {
    return { action: summary.parentElement?.hasAttribute('open') ? 'close_faq' : 'open_faq' }
  }

  const link = target.closest<HTMLAnchorElement>('a[href]')
  if (!link || link.hasAttribute('data-analytics-event')) return
  let url: URL
  try {
    url = new URL(link.href, origin)
  } catch {
    return
  }
  if (url.origin !== origin) return
  const targetPath = url.pathname.replace(/\/+$/, '')
  if (targetPath === pagePath) return
  const plugin = getPluginAnalyticsContext(targetPath)
  if (plugin) {
    return {
      action:
        plugin.page_type === 'plugins_hub'
          ? 'open_plugins'
          : plugin.page_type === 'plugins_detail'
            ? 'open_plugin'
            : 'select_category',
      target_path: targetPath,
    }
  }
  if (link.closest('main[data-plugins-page]')) {
    if (targetPath.startsWith('/assets/')) return { action: 'open_sample', target_path: targetPath }
    if (/^\/(?:resources|use-cases|use-cases-library)(?:\/|$)/.test(targetPath)) {
      return { action: 'open_related_resource', target_path: targetPath }
    }
  }
}
