import { describe, expect, it } from 'vitest'

import { legacyPageRedirectPath } from '@/lib/site/legacy-redirects'

describe('legacy page redirects', () => {
  it('maps the GSC-reported old URLs to their live pages', () => {
    expect(legacyPageRedirectPath('/blog/ai-writing-assistant')).toBe(
      '/blog/how-to-use-ai-writing-assistant',
    )
    expect(legacyPageRedirectPath('/blog/ai-in-project-management')).toBe(
      '/blog/how-to-use-ai-in-project-management',
    )
    expect(legacyPageRedirectPath('/features/intent-alignment')).toBe('/features')
    expect(legacyPageRedirectPath('/resources/blog.html')).toBe('/blog')
    expect(legacyPageRedirectPath('/company/pricing.html')).toBe('/pricing')
  })

  it('accepts trailing slashes and ignores unrelated paths', () => {
    expect(legacyPageRedirectPath('/company/pricing.html/')).toBe('/pricing')
    expect(legacyPageRedirectPath('/company/pricing')).toBeNull()
    expect(legacyPageRedirectPath('/blog/ai-writing-assistant-2')).toBeNull()
  })
})
