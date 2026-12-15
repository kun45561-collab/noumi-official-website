import { describe, expect, it } from 'vitest'
import { prepareFeatureHtml } from '@/lib/site/legacy-feature'
import { retiredUseCaseResponse, withoutRetiredUseCase } from '@/lib/site/retired-use-case'

describe('retired PM route', () => {
  it('returns Gone before handling cached pages, including the original HTML URL', async () => {
    for (const suffix of ['', '/', '.html']) {
      const path = '/use-cases/product-manager' + suffix
      const response = retiredUseCaseResponse('GET', path)
      expect(response?.status).toBe(410)
      expect(response?.headers.get('x-robots-tag')).toBe('noindex')
      expect(retiredUseCaseResponse('HEAD', path)?.body).toBeNull()
    }
    expect(retiredUseCaseResponse('GET', '/use-cases/journalist')).toBeNull()
    expect(retiredUseCaseResponse('GET', '/blog/best-ai-tools-for-product-managers')).toBeNull()
  })
  it('drops stale sections and individual links in both text feeds', () => {
    const feed = [
      '## Use Cases',
      '### Product Manager',
      'Old text',
      '**URL:** https://noumi.ai/use-cases/product-manager',
      '### Journalist',
      'Keep this',
      '- **Product Manager:** https://noumi.ai/use-cases/product-manager',
      '- **Resources:** https://noumi.ai/resources',
    ].join('\n')
    expect(withoutRetiredUseCase(feed)).toBe(
      '## Use Cases\n### Journalist\nKeep this\n- **Resources:** https://noumi.ai/resources',
    )
  })
})
describe('original feature templates', () => {
  const template =
    '<main><img src="/demo-hero.webp" loading="lazy" alt="Plan"><p class="pm-hero-sub">Editor copy</p><section class="sec sec--why"><h2>Plan</h2><h4>Review</h4><a href="persistent-memory.html">Memory</a><a href="https://noumi.ai/blog/ai-in-project-management" class="pm-blog-link">Retired</a></section></main><section class="cta-band" aria-label="Call to action"><h2>Old invitation</h2><div class="cta-band-btns"><a href="../invite.html" class="cta-band-btn">Try Noumi</a></div></section><script>afterBand()</script>'
  it.each(['autonomous-execution', 'persistent-memory', 'self-evolving-skills'])(
    'fixes the old markup for %s',
    (slug) => {
      const html = prepareFeatureHtml(slug, template)
      expect(html).not.toMatch(/<\/?main>|<h4>|invite\.html|ai-in-project-management/)
      expect(html).toContain('href="/features/persistent-memory"')
      expect(html).toContain('fetchpriority="high"')
      expect(html).toContain('Editor copy')
      expect(html).toContain('Presales example')
      expect(html.match(/Try Noumi Free/g)).toHaveLength(1)
      expect(html).toContain('feature_hero_try_free')
      expect(html).not.toMatch(/cta-band|Old invitation|feature_cta_band_try_free/)
      expect(html).toContain('<script>afterBand()</script>')
    },
  )
  it('uses the site fonts instead of overriding them in the imported stylesheet', () => {
    const style =
      '<style>:root { --ff-display: "Playfair Display", Georgia, serif; --ff-body: "DM Sans", system-ui, sans-serif; --ink: black; } body { font-family: var(--ff-body); }</style>'
    const html = prepareFeatureHtml('persistent-memory', style + template)
    expect(html).not.toMatch(/Playfair Display|DM Sans/)
    expect(html).toContain('--ink: black;')
    expect(html).toContain('font-family: var(--ff-body)')
    expect(prepareFeatureHtml('other', style)).toBe(style)
  })

  it('leaves unrelated CMS markup and scripts alone', () => {
    const other = '<main><p class="pm-hero-sub">Custom</p><script>init()</script></main>'
    expect(prepareFeatureHtml('another', other)).toEqual(other)
    expect(prepareFeatureHtml('toString', other)).toEqual(other)
  })
})
