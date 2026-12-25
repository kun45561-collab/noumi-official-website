import { describe, expect, it } from 'vitest'
import { getCanonicalRedirectUrl } from '@/lib/site/plugin-paths'
import { isUnfilteredPluginQuery } from '@/lib/site/plugin-query'
import {
  getAllPlugins,
  getPluginDetailPath,
  getPluginsSitemapPaths,
  PLUGIN_CATEGORIES,
} from '@/lib/site/plugins-catalog'
import { createPluginCategoryMetadata, createPluginsHubMetadata } from '@/lib/site/plugins-seo'

const redirect = (path: string, method = 'GET') =>
  getCanonicalRedirectUrl(new URL(path, 'https://noumi.ai'), method)

describe('plugin routes', () => {
  it('redirects old detail URLs in one hop without losing attribution', () => {
    for (const item of getAllPlugins()) {
      const path = getPluginDetailPath(item)
      expect(redirect('/plugins/' + item.slug + '/?utm_source=site')?.href).toBe(
        'https://noumi.ai' + path + '?utm_source=site',
      )
      expect(redirect(path.toUpperCase(), 'HEAD')?.pathname).toBe(path)
      expect(redirect(path)).toBeNull()
    }
    expect(redirect('/plugins/linkedin', 'POST')).toBeNull()
    expect(redirect('/plugins/nonexistent')).toBeNull()
    expect(redirect('/plugins/mermaid-diagrams')?.pathname).toBe('/plugins/mcp')
    expect(redirect('/blog/?q=one')?.href).toBe('https://noumi.ai/blog?q=one')
  })

  it('canonicalizes legacy filters and excludes filtered content from indexing', () => {
    const migrated = redirect('/plugins/?category=Packages&scenario=insights&q=Sales')
    expect(migrated?.pathname).toBe('/plugins/packages')
    expect(Object.fromEntries(migrated!.searchParams)).toEqual({ workflow: 'insights', q: 'Sales' })
    expect(redirect('/plugins?category=unknown')).toBeNull()
    expect(isUnfilteredPluginQuery({})).toBe(true)
    expect(isUnfilteredPluginQuery({ q: 'Sales' })).toBe(false)
    expect(isUnfilteredPluginQuery({ workflow: 'insights' })).toBe(false)
    expect(createPluginsHubMetadata(false).robots).toMatchObject({ index: false })
    expect(createPluginCategoryMetadata(PLUGIN_CATEGORIES[0], false).robots).toMatchObject({
      index: false,
    })
  })

  it('lists each public plugin and category exactly once with revision dates', () => {
    const entries = getPluginsSitemapPaths()
    const paths = entries.map((item) => item.path)
    expect(paths).toEqual([
      '/plugins',
      ...PLUGIN_CATEGORIES.map((item) => item.path),
      ...getAllPlugins().map(getPluginDetailPath),
    ])
    expect(new Set(paths).size).toBe(paths.length)
    for (const entry of entries) expect(entry.lastModified).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(paths.some((path) => path.includes('/lark-'))).toBe(false)
  })
})
