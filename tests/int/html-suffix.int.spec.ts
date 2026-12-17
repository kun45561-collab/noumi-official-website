import { describe, expect, it } from 'vitest'

import { htmlSuffixRedirectPath } from '@/lib/site/html-suffix'

describe('html suffix redirects', () => {
  it('maps page .html paths to their canonical suffix-free path', () => {
    expect(htmlSuffixRedirectPath('GET', '/features/self-evolving-skills.html')).toBe(
      '/features/self-evolving-skills',
    )
    expect(htmlSuffixRedirectPath('HEAD', '/blog/how-to-use-ai-writing-assistant.html')).toBe(
      '/blog/how-to-use-ai-writing-assistant',
    )
    expect(htmlSuffixRedirectPath('GET', '/about.HTML')).toBe('/about')
  })

  it('maps index.html to the site root', () => {
    expect(htmlSuffixRedirectPath('GET', '/index.html')).toBe('/')
  })

  it('leaves non-page requests alone', () => {
    expect(htmlSuffixRedirectPath('POST', '/about.html')).toBeNull()
    expect(htmlSuffixRedirectPath('GET', '/about')).toBeNull()
    expect(htmlSuffixRedirectPath('GET', '/assets/preview/case.html')).toBeNull()
    expect(htmlSuffixRedirectPath('GET', '/compare-pages/assets/report.html')).toBeNull()
    expect(htmlSuffixRedirectPath('GET', '/_next/static/chunk.html')).toBeNull()
    expect(htmlSuffixRedirectPath('GET', '/recordings/r1/player.html')).toBeNull()
    expect(htmlSuffixRedirectPath('GET', '/docs/release.notes.html')).toBeNull()
  })
})
