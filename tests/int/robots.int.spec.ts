import { afterEach, describe, expect, it, vi } from 'vitest'

import robots from '../../src/app/robots'

describe('robots.txt', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('blocks non-SEO paths in production while allowing pages and static assets', async () => {
    vi.stubEnv('NEXT_PUBLIC_APP_ENV', 'production')

    const result = await robots()
    const rules = Array.isArray(result.rules) ? result.rules : [result.rules]

    expect(rules[0]).toMatchObject({
      allow: '/',
      disallow: ['/admin', '/preview', '/ingest', '/app-version.json'],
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
