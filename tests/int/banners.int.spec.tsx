import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { cleanup, render, fireEvent } from '@testing-library/react'
import {
  bannerStyle,
  validBannerHref,
  validBannerPaths,
  bannerStatus,
  matchesBanner,
  type PublicBanner,
} from '@/lib/site/banner'
import { Banners } from '@/collections/Banners'
import { OfficialBetaBanner } from '@/components/site/official/OfficialBetaBanner'

vi.mock('@/lib/site/consent', () => ({
  COOKIE_CONSENT_CHANGE_EVENT: 'consent',
  readStoredConsent: () => ({ analytics: true }),
}))
const capture = vi.hoisted(() => vi.fn())
vi.mock('next/navigation', () => ({ usePathname: () => '/' }))
vi.mock('@/components/site/OfficialAnalyticsProvider', () => ({
  useOfficialAnalytics: () => ({ capture }),
}))
const item: PublicBanner = {
  id: 94,
  createdAt: '2026-12-01T00:00:00.000Z',
  scope: 'all',
  message: 'Free Presales Library: 165 RFP Templates',
  cta: 'Explore',
  href: '/resources',
  color: '#242033',
  dismissible: true,
}
const renderBanner = (items: PublicBanner[]) => (
  <OfficialBetaBanner initial={{ items, nextAt: null, generatedAt: Date.now() }} />
)
afterEach(() => {
  cleanup()
  localStorage.clear()
  capture.mockClear()
})
describe('CMS banner', () => {
  it('renders only the first applicable campaign, preserving resource links', () => {
    const html = renderToStaticMarkup(
      renderBanner([
        { ...item, id: 1, scope: 'paths', paths: '/other', message: 'Unrelated' },
        item,
        { ...item, id: 3, message: 'Lower priority' },
      ]),
    )
    expect(html).toContain('href="/resources"')
    expect(html).toContain('Free Presales Library: 165 RFP Templates')
    expect(html).not.toMatch(/Lower priority|Unrelated|what-is-ai-in-hr/)
    expect(renderToStaticMarkup(renderBanner([]))).toBe('')
  })
  it('keeps a dismissal local to one campaign and records one impression', () => {
    const view = render(renderBanner([item]))
    fireEvent.click(view.getByRole('button'))
    expect(view.queryByRole('complementary')).toBeNull()
    view.unmount()
    const again = render(renderBanner([item]))
    expect(again.queryByRole('button')).toBeNull()
    expect(capture.mock.calls.map(([event]) => event)).toEqual([
      'banner_viewed',
      'banner_dismissed',
    ])
    again.unmount()
    expect(render(renderBanner([{ ...item, id: 95 }])).getByRole('button')).toBeTruthy()
  })
  it('uses inclusive starts, exclusive ends and distinct states', () => {
    const t = Date.parse('2026-12-15T08:00:00Z')
    const row = {
      ...item,
      enabled: true,
      _status: 'published' as const,
      startsAt: new Date(t).toISOString(),
      endsAt: new Date(t + 1000).toISOString(),
    }
    expect([t - 1, t, t + 1000].map((n) => bannerStatus(row, n))).toEqual([
      '待上线',
      '展示中',
      '已结束',
    ])
    expect(matchesBanner(row, '/', t + 1000)).toBe(false)
    expect(bannerStatus({ ...row, enabled: false }, t)).toBe('已停用')
    expect(bannerStatus({ ...row, _status: 'draft' }, t)).toBe('草稿')
  })
  it('scopes paths to whole segments', () => {
    const scoped = { ...item, scope: 'paths' as const, paths: '/pricing\n/blog/*' }
    expect(validBannerPaths(scoped.paths)).toBe(true)
    expect(validBannerPaths('//example.com')).toBe(false)
    expect(
      ['/pricing/', '/blog', '/blog/a', '/blogroll', '/pricing/other', '/'].map((p) =>
        matchesBanner(scoped, p, 0),
      ),
    ).toEqual([true, true, true, false, false, false])
    expect(matchesBanner({ ...item, scope: 'home' }, '/pricing', 0)).toBe(false)
  })
  it('checks destinations and text contrast', () => {
    expect(['/', '/a?q=b#c', 'https://noumi.ai'].every(validBannerHref)).toBe(true)
    expect(
      [
        '//test.invalid',
        '/\\evil',
        'javascript:alert(1)',
        'https://a@b.com',
        'http://example.com',
      ].some(validBannerHref),
    ).toBe(false)
    for (let n = 0; n < 256; n++)
      expect(
        bannerStyle('#' + n.toString(16).padStart(2, '0').repeat(3)).contrast,
      ).toBeGreaterThanOrEqual(4.5)
  })
  it('limits campaign management to editors and admins', async () => {
    for (const role of ['admin', 'content-editor', 'translator', 'viewer', 'legal-editor', null]) {
      const args = { req: { user: role ? { collection: 'users', roles: [role] } : null } } as never
      expect(await Banners.access!.read!(args)).toBe(Boolean(role))
      for (const method of ['create', 'update', 'delete'] as const)
        expect(await Banners.access![method]!(args)).toBe(
          role === 'admin' || role === 'content-editor',
        )
    }
  })
})
