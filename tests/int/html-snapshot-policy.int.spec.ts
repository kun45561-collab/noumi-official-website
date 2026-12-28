import { describe, expect, it } from 'vitest'
import { allowsHtmlSnapshot } from '@/lib/site/html-snapshot-policy'

describe('HTML snapshot eligibility', () => {
  it('does not replay or cache streamed noindex error pages', () => {
    expect(allowsHtmlSnapshot('<meta name="robots" content="noindex"/><h1>404</h1>')).toBe(false)
  })
  it('recognizes attribute order, case and alternate quoting', () => {
    expect(allowsHtmlSnapshot("<META content='NOINDEX, nofollow' name='robots'>")).toBe(false)
    expect(allowsHtmlSnapshot('<meta name="googlebot" content="noindex,follow">')).toBe(false)
  })
  it('rejects route-loading skeletons and full HTML documents missing a head title', () => {
    expect(
      allowsHtmlSnapshot(
        '<!DOCTYPE html><html><head><title>Blog</title></head><body><main class="page-body route-loading">Loading page content</main></body></html>',
      ),
    ).toBe(false)
    expect(
      allowsHtmlSnapshot(
        '<!DOCTYPE html><html><head><meta charset="utf-8"/></head><body><main><h1>Article</h1></main></body></html>',
      ),
    ).toBe(false)
    expect(
      allowsHtmlSnapshot(
        '<!DOCTYPE html><html><head><meta charset="utf-8"/><title>How to Use AI for RFPs | Noumi</title></head><body><main><h1>How to Use AI for RFPs</h1></main></body></html>',
      ),
    ).toBe(true)
  })
  it('keeps ordinary pages eligible and does not confuse prose with robots metadata', () => {
    expect(
      allowsHtmlSnapshot('<meta name="robots" content="index,follow"><p>noindex explained</p>'),
    ).toBe(true)
    expect(allowsHtmlSnapshot('<meta name="description" content="noindex explained">')).toBe(true)
  })
})

describe('Plugins HTML snapshots', () => {
  const eligible = (html: string) => allowsHtmlSnapshot(html, '/plugins/connectors/gmail')
  const tags = [
    '<title>Plugins</title>',
    '<meta name="description" content="How noindex works">',
    '<meta content="index,follow" name="robots">',
    '<meta property="og:title" content="Plugins">',
    '<meta property="og:image" content="/hero.webp">',
    '<link href="https://noumi.ai/plugins" rel="canonical">',
  ]
  const page = (head = tags.join(''), extra = '') =>
    '<html><head>' + head + '</head><body><main><h1>Plugins</h1>' + extra + '</main></body></html>'

  it('accepts complete public pages and ignores prose about noindex', () => {
    expect(eligible(page())).toBe(true)
  })
  it('requires the heading text inside main, including styled titles', () => {
    const sample = (heading: string) => page().replace('<h1>Plugins</h1>', heading)
    expect(eligible(sample('<h1><span>AI Plugins</span></h1>'))).toBe(true)
    expect(eligible(sample('<h1> <span>&nbsp;</span> </h1>'))).toBe(false)
    expect(eligible(sample('<h1>Plugins'))).toBe(false)
    expect(eligible(sample('').replace('</body>', '<h1>Footer</h1></body>'))).toBe(false)
  })
  it.each(tags)('requires %s in the initial head', (tag) => {
    expect(eligible(page(tags.filter((t) => t !== tag).join(''), tag))).toBe(false)
  })
  it.each([
    "<META content='NOINDEX, nofollow' name='robots'>",
    '<meta name="googlebot" content="noindex,follow">',
    '<meta name="robots" content="none">',
    '<div hidden id="S:1">pending</div>',
    '<script>$RC("B:0","S:0")</script>',
    'Loading page content',
    '<div class="route-loading"></div>',
  ])('rejects incomplete or non-indexable responses containing %s', (token) => {
    expect(eligible(page(undefined, token))).toBe(false)
  })
  it('rejects truncated pages and missing content', () => {
    expect(eligible(page().split('</main>')[0])).toBe(false)
    expect(eligible(page().replace('<h1>Plugins</h1>', ''))).toBe(false)
  })
  it('limits the extra requirements to the plugin hub and its descendants', () => {
    const partial = '<html><head><title>Page</title></head><body></body></html>'
    expect(allowsHtmlSnapshot(partial, '/plugins')).toBe(false)
    expect(allowsHtmlSnapshot(partial, '/plugins/connectors')).toBe(false)
    expect(allowsHtmlSnapshot(partial, '/plugins-other')).toBe(true)
    expect(allowsHtmlSnapshot(partial, '/resources')).toBe(true)
  })
})
