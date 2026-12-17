import { afterEach, describe, expect, it, vi } from 'vitest'

import robots from '../../src/app/robots'

describe('robots.txt', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('blocks resource assets in production without blocking pages, favicon or _next', async () => {
    vi.stubEnv('NEXT_PUBLIC_APP_ENV', 'production')

    const result = await robots()
    const rules = Array.isArray(result.rules) ? result.rules : [result.rules]

    expect(rules[0]).toMatchObject({
      allow: '/',
      disallow: ['/assets/', '/compare-pages/assets/', '/*.woff2$', '/app-version.json'],
      userAgent: '*',
    })
    expect(result.sitemap).toContain('/sitemap.xml')
  })

  it('keeps local and staging fully disallowed', async () => {
    for (const env of ['local', 'staging']) {
      vi.stubEnv('NEXT_PUBLIC_APP_ENV', env)
      const result = await robots()
      expect(result.rules).toMatchObject({ disallow: '/', userAgent: '*' })
    }
  })
})
