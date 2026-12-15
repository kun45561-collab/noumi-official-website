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
