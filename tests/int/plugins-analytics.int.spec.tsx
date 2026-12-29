import Link from 'next/link'
import React from 'react'
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const sdk = vi.hoisted(() => ({
  capture: vi.fn(),
  get_distinct_id: vi.fn(() => 'test-anonymous-id'),
  init: vi.fn(),
}))

vi.mock('next/navigation', () => ({ usePathname: () => window.location.pathname }))
vi.mock('posthog-js', () => ({ default: sdk }))
vi.mock('@/lib/site/replay/recorder', () => ({ trackOfficialReplay: vi.fn() }))
vi.mock('@/lib/site/device-fingerprint', () => ({ readDeviceFingerprint: vi.fn(async () => '') }))

import { OfficialAnalyticsProvider } from '@/components/site/OfficialAnalyticsProvider'
import { OfficialFooterProductLink } from '@/components/site/official/OfficialFooterControls'
import {
  OfficialHomeFooter,
  OfficialHomeHeader,
} from '@/components/site/official/OfficialHomeChrome'
import { productEntry } from '@/components/site/official/headlands/productEntry'
import { copyPluginText } from '@/components/site/plugins/copyPluginText'
import { normalizeOfficialPagePath, officialPageGroup } from '@/lib/site/analytics'
import { clearOfficialFirstTouch, resolveOfficialFirstTouch } from '@/lib/site/attribution'
import { writeStoredConsent } from '@/lib/site/consent'
import { getPluginAnalyticsContext } from '@/lib/site/plugins-analytics'
import {
  buildPluginAppUrl,
  getPluginBySlug,
  getPluginDetailPath,
  getPluginsSitemapPaths,
} from '@/lib/site/plugins-catalog'

const config = {
  apiHost: '/ingest',
  enabled: true,
  projectKey: 'phc_test',
  uiHost: 'https://us.posthog.com',
}

const examplePage = '/plugins/connectors/google-drive'
const rawQuery = 'sample-private-marker'

function actions() {
  return sdk.capture.mock.calls.filter((call) => call[1].action)
}

async function init(children: React.ReactNode = null) {
  const tree = render(<OfficialAnalyticsProvider>{children}</OfficialAnalyticsProvider>)
  await waitFor(() => expect(sdk.init).toHaveBeenCalledTimes(1))
  return tree
}

beforeEach(() => {
  window.history.replaceState({}, '', '/plugins')
  window.localStorage.clear()
  window.sessionStorage.clear()
  clearOfficialFirstTouch()
  vi.clearAllMocks()
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => Response.json(config)),
  )
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  Reflect.deleteProperty(navigator, 'clipboard')
  Reflect.deleteProperty(document, 'execCommand')
})

it('classifies all 65 plugin pages including the two details omitted from the sitemap', () => {
  const pages = [
    ...getPluginsSitemapPaths().map(({ path }) => path),
    ...['lark-cli', 'lark-im'].map((slug) => getPluginDetailPath(getPluginBySlug(slug)!)),
  ]
  expect(pages).toHaveLength(65)
  for (const path of pages) {
    const [, , category, slug] = path.split('/')
    expect(normalizeOfficialPagePath(`${path}/?test=fixture#anchor`)).toBe(path)
    expect(officialPageGroup(path)).toBe('plugins')
    expect(getPluginAnalyticsContext(path)).toEqual({
      content_cluster: `plugins_${category || 'all'}`,
      page_type: slug ? 'plugins_detail' : category ? 'plugins_category' : 'plugins_hub',
    })
  }
  expect(normalizeOfficialPagePath('/plugins/private/path')).toBe('/other')
  expect(normalizeOfficialPagePath('/plugins/connectors/a/b')).toBe('/other')
})

it('keeps SDK page attribution and removes private filter text from current, previous, and initial URLs', async () => {
  const pathname = '/plugins/connectors'
  const url = `${window.location.origin}${pathname}?q=${rawQuery}&utm_source=test-source&utm_medium=test-medium&utm_campaign=test-campaign`
  window.history.replaceState({}, '', url)
  await init()
  const sanitize = sdk.init.mock.calls[0][1].sanitize_properties
  const properties = sanitize({
    $pathname: pathname,
    $current_url: url,
    $prev_pageview_url: url,
    $session_entry_url: url,
    $initial_current_url: url,
  })
  expect(properties).toMatchObject({
    landing_page: pathname,
    page_path: pathname,
    page_group: 'plugins',
    page_type: 'plugins_category',
    content_cluster: 'plugins_connectors',
    first_touch_landing_page: pathname,
    utm_source: 'test-source',
    utm_medium: 'test-medium',
    utm_campaign: 'test-campaign',
  })
  expect(JSON.stringify(properties)).not.toContain(rawQuery)
  expect(properties.$current_url).toContain('utm_source=test-source')
  expect(sanitize({ source_path: examplePage, $pathname: '/plugins/skills' })).toMatchObject({
    page_path: examplePage,
    page_type: 'plugins_detail',
    content_cluster: 'plugins_connectors',
  })
})

it('sends one action per change, leaves basic analytics enabled, and stops optional events on denial', async () => {
  const tree = await init(
    <main data-plugins-page>
      <section data-analytics-placement="browse">
        <nav>
          <Link href="/plugins/skills" onClick={(e) => e.preventDefault()}>
            <span>Skills</span>
          </Link>
        </nav>
        <button data-plugin-action="select_workflow" data-plugin-value="requirements">
          Filter
        </button>
        <input data-plugin-search type="search" />
        <button data-plugin-action="clear_search">Clear</button>
      </section>
      <details>
        <summary>FAQ</summary>
        <p>Answer</p>
      </details>
    </main>,
  )
  const search = tree.getByRole('searchbox')
  const filter = tree.getByText('Filter')
  fireEvent.click(filter)
  fireEvent.input(search, { target: { value: rawQuery } })
  expect(actions()).toHaveLength(0)
  expect(sdk.capture).toHaveBeenCalledWith('landing_page_viewed', {})

  writeStoredConsent(true, true, true)
  fireEvent.input(search, { target: { value: `${rawQuery}-1` } })
  fireEvent.input(search, { target: { value: `${rawQuery}-2` } })
  fireEvent.click(tree.getByText('Clear'))
  fireEvent.input(search, { target: { value: `${rawQuery}-3` } })
  fireEvent.click(filter)
  fireEvent.click(tree.getByText('FAQ'))
  fireEvent.click(tree.getByText('Skills'))
  expect(actions().map(([, p]) => p.action)).toEqual([
    'search_plugins',
    'clear_search',
    'search_plugins',
    'select_workflow',
    'open_faq',
    'select_category',
  ])
  expect(actions()[3][1]).toMatchObject({ asset_id: 'requirements', placement: 'browse' })
  expect(actions()[5][1]).toMatchObject({ target_path: '/plugins/skills', placement: 'browse' })
  expect(JSON.stringify(actions())).not.toContain(rawQuery)

  writeStoredConsent(false, true, false)
  fireEvent.click(filter)
  writeStoredConsent(true, true, true)
  expect(actions()).toHaveLength(6)
})

it('only signals a successful copy with a fixed subtype and ordinal', async () => {
  window.history.replaceState({}, '', examplePage)
  const clipboard = { writeText: vi.fn(async () => {}) }
  Object.defineProperty(navigator, 'clipboard', { value: clipboard, configurable: true })
  await init()
  await act(async () => {
    expect(await copyPluginText(rawQuery, 'demo_prompt', 0)).toBe(true)
  })
  expect(actions()).toHaveLength(0)

  writeStoredConsent(true, true, true)
  await act(async () => {
    expect(await copyPluginText(rawQuery, 'demo_prompt', 1)).toBe(true)
  })
  expect(actions()).toEqual([
    [
      'free_resource_copy_completed',
      {
        action: 'copy_plugin_example',
        asset_subtype: 'demo_prompt',
        asset_id: '2',
        source_path: examplePage,
        placement: 'content',
      },
    ],
  ])
  expect(JSON.stringify(actions())).not.toContain(rawQuery)

  clipboard.writeText.mockRejectedValueOnce(new Error('Clipboard blocked'))
  Object.defineProperty(document, 'execCommand', { value: () => false, configurable: true })
  await act(async () => {
    expect(await copyPluginText(rawQuery, 'demo_prompt', 2)).toBe(false)
  })
  expect(actions()).toHaveLength(1)
})

it.each([false, true])(
  'sends the existing product CTA once with consent %s and passes attribution on the native link',
  async (consent) => {
    writeStoredConsent(false, true, consent)
    window.history.replaceState({}, '', `${examplePage}?utm_source=example-source`)
    const tree = await init(
      <a
        href="https://app.noumi.ai/spaces/@me/training?type=connector&utm_source=noumi_site"
        data-analytics-event="official_cta_clicked"
        data-analytics-cta-id="plugins_detail_google-drive_primary"
        data-analytics-placement="content"
        data-analytics-target-path="/spaces/@me/training?type=connector"
        onClick={(e) => e.preventDefault()}
      >
        <span>Try Google Drive in Noumi</span>
      </a>,
    )
    const link = tree.getByRole('link') as HTMLAnchorElement
    fireEvent.click(link.firstElementChild!)
    expect(sdk.capture.mock.calls.filter(([event]) => event === 'official_cta_clicked')).toEqual([
      [
        'official_cta_clicked',
        expect.objectContaining({
          cta_id: 'plugins_detail_google-drive_primary',
          source_path: examplePage,
          target_path: '/spaces/@me/training',
        }),
      ],
    ])
    const result = new URL(link.href)
    expect(result.origin).toBe('https://app.noumi.ai')
    expect(result.searchParams.get('utm_source')).toBe('noumi_site')
    expect(result.searchParams.get('first_touch_source')).toBe('example-source')
    expect(result.searchParams.get('landing_page')).toBe(examplePage)
    expect(result.searchParams.get('first_touch_landing_page')).toBe(examplePage)
    expect(result.searchParams.get('page_type')).toBe('plugins_detail')
    expect(result.searchParams.get('content_cluster')).toBe('plugins_connectors')
    expect(result.searchParams.get('posthog_anonymous_distinct_id')).toBe(
      consent ? 'test-anonymous-id' : null,
    )
    expect(actions()).toHaveLength(0)
  },
)

function getExampleAppUrl() {
  return buildPluginAppUrl({
    category: 'connectors',
    slug: 'google-drive',
    placement: 'detail_google-drive_primary',
    landingPage: examplePage,
  })
}

it('supplies a canonical first touch fallback in the native plugin link', () => {
  const fields = new URL(getExampleAppUrl()).searchParams
  expect(fields.get('landing_page')).toBe(examplePage)
  expect(fields.get('first_touch_landing_page')).toBe(examplePage)
  expect(fields.get('utm_source')).toBe('noumi_site')
  expect(fields.get('utm_medium')).toBe('plugins')
  expect(fields.get('utm_campaign')).toBe('plugin_google-drive')
  expect(fields.get('posthog_anonymous_distinct_id')).toBeNull()
  expect(fields.get('visitor_id')).toBeNull()
})

it('keeps the prior meaningful touch across plugin navigation without overriding native CTA UTMs', async () => {
  const priorPage = '/plugins/skills'
  resolveOfficialFirstTouch({
    baseUrl: window.location.origin,
    pathname: priorPage,
    referrer: 'https://example.test/article',
    search: '?utm_source=newsletter&utm_medium=email&utm_campaign=winter',
  })
  window.history.replaceState({}, '', examplePage)
  writeStoredConsent(false, true, false)
  const tree = await init(
    <a href={getExampleAppUrl()} onClick={(event) => event.preventDefault()}>
      Try Noumi
    </a>,
  )
  const link = tree.getByRole('link') as HTMLAnchorElement
  fireEvent.click(link)
  const fields = new URL(link.href).searchParams
  expect(fields.get('landing_page')).toBe(examplePage)
  expect(fields.get('first_touch_landing_page')).toBe(priorPage)
  expect(fields.get('first_touch_source')).toBe('newsletter')
  expect(fields.get('first_touch_medium')).toBe('email')
  expect(fields.get('first_touch_campaign')).toBe('winter')
  expect(fields.get('utm_source')).toBe('noumi_site')
  expect(fields.get('utm_medium')).toBe('plugins')
  expect(fields.get('utm_campaign')).toBe('plugin_google-drive')
  expect(fields.get('posthog_anonymous_distinct_id')).toBeNull()
  expect(fields.get('visitor_id')).toBeNull()
})

it.each([
  'https://www.noumi.ai/auth',
  'https://noumi.ai/auth/',
  '/auth',
  'https://app.noumi.ai/auth',
])(
  'routes the standard header login %s directly to the app with public fallback attribution',
  (legacyHref) => {
    const url = new URL(productEntry(examplePage, legacyHref))
    expect(url.origin).toBe('https://app.noumi.ai')
    expect(url.pathname).toBe('/auth')
    expect(Object.fromEntries(url.searchParams)).toEqual({
      landing_page: examplePage,
      first_touch_landing_page: examplePage,
      content_cluster: 'plugins_connectors',
      page_type: 'plugins_detail',
    })
  },
)

it('preserves configured destinations and the current behavior on other pages', () => {
  const custom = 'https://demo.example.test/auth?flow=demo'
  const legacy = 'https://www.noumi.ai/auth'
  expect(productEntry(examplePage, custom)).toBe(custom)
  expect(productEntry('/features', legacy)).toBe(legacy)
  expect(productEntry('/', custom)).toBe(custom)
  expect(productEntry('/', legacy)).toBe('https://app.noumi.ai/auth')
  expect(productEntry('/', '/auth')).toBe('https://app.noumi.ai/auth')
})

it('keeps the real first touch for shared header and CMS footer signup links', async () => {
  const legacy = 'https://www.noumi.ai/auth'
  resolveOfficialFirstTouch({
    baseUrl: window.location.origin,
    pathname: '/features',
    referrer: 'https://example.test/article',
    search: '?utm_source=search&utm_medium=organic&utm_campaign=example',
  })
  window.history.replaceState({}, '', examplePage)
  writeStoredConsent(false, true, false)
  const tree = await init(
    <div onClick={(event) => event.preventDefault()}>
      <OfficialHomeHeader pathname={examplePage} />
      <footer>
        <OfficialFooterProductLink href={legacy} label="Start a workspace" />
      </footer>
    </div>,
  )
  const headerLinks = tree.container.querySelectorAll<HTMLAnchorElement>(
    '[data-analytics-cta-id="home_header_try_free"]',
  )
  const footerLink = tree.getByText('Start a workspace') as HTMLAnchorElement
  expect(headerLinks).toHaveLength(2)
  for (const link of [...headerLinks, footerLink]) {
    const native = new URL(link.href)
    expect(native.origin).toBe('https://app.noumi.ai')
    expect(native.pathname).toBe('/auth')
    expect(native.searchParams.get('first_touch_landing_page')).toBe(examplePage)
    fireEvent.click(link)
    const fields = new URL(link.href).searchParams
    expect(fields.get('landing_page')).toBe(examplePage)
    expect(fields.get('first_touch_landing_page')).toBe('/features')
    expect(fields.get('first_touch_source')).toBe('search')
    expect(fields.get('official_cta_id')).toBe(link.dataset.analyticsCtaId)
    expect(fields.get('posthog_anonymous_distinct_id')).toBeNull()
    expect(fields.get('visitor_id')).toBeNull()
  }
  const calls = sdk.capture.mock.calls.filter(([event]) => event === 'official_cta_clicked')
  expect(calls.map(([, properties]) => properties.placement)).toEqual([
    'header',
    'header',
    'footer',
  ])
  expect(calls.map(([, properties]) => properties.target_path)).toEqual(['/auth', '/auth', '/auth'])
})

it('records one consented ingress from a non-Plugins page for header and footer navigation', async () => {
  window.history.replaceState({}, '', '/features')
  const tree = await init(
    <div onClick={(event) => event.preventDefault()}>
      <OfficialHomeHeader pathname="/features" />
      <OfficialHomeFooter />
    </div>,
  )
  const headerLink = tree.container.querySelector(
    'header a[data-plugin-navigation][href="/plugins"]',
  )!
  const categoryLink = tree.container.querySelector(
    'header [data-plugin-navigation] a[href="/plugins/skills"]',
  )!
  const footerLink = tree.container.querySelector(
    'footer a[data-plugin-navigation][href="/plugins"]',
  )!
  expect(headerLink).toBeTruthy()
  expect(categoryLink).toBeTruthy()
  expect(footerLink).toBeTruthy()

  fireEvent.click(headerLink)
  fireEvent.click(categoryLink)
  fireEvent.click(footerLink)
  expect(actions()).toHaveLength(0)

  writeStoredConsent(true, true, true)
  fireEvent.click(headerLink)
  fireEvent.click(categoryLink)
  fireEvent.click(footerLink)
  expect(actions()).toEqual([
    [
      'official_page_engagement',
      {
        action: 'open_plugins',
        placement: 'header',
        source_path: '/features',
        target_path: '/plugins',
      },
    ],
    [
      'official_page_engagement',
      {
        action: 'select_category',
        placement: 'header',
        source_path: '/features',
        target_path: '/plugins/skills',
      },
    ],
    [
      'official_page_engagement',
      {
        action: 'open_plugins',
        placement: 'footer',
        source_path: '/features',
        target_path: '/plugins',
      },
    ],
  ])
})
