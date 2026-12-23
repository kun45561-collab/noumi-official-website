import React from 'react'
import { act, cleanup, render, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const sdk = vi.hoisted(() => ({
  capture: vi.fn(),
  get_distinct_id: vi.fn(),
  init: vi.fn(),
}))

vi.mock('next/navigation', () => ({ usePathname: () => '/' }))
vi.mock('posthog-js', () => ({ default: sdk }))
vi.mock('@/lib/site/replay/recorder', () => ({ trackOfficialReplay: vi.fn() }))
vi.mock('@/lib/site/device-fingerprint', () => ({
  readDeviceFingerprint: vi.fn(async () => 'abcdef012345'),
}))

import { OfficialAnalyticsProvider } from '@/components/site/OfficialAnalyticsProvider'
import { CaseDemoHeader, CaseTryLink } from '@/components/site/usecase-library/CaseDemoHeader'
import { ResourceAction } from '@/components/site/free-library/FreeLibraryControls'
import { clearOfficialFirstTouch } from '@/lib/site/attribution'
import type { PublicOfficialAnalyticsConfig } from '@/lib/site/analytics'

const VISITOR_ID = '0193f5e0-1111-4111-8111-aaaaaaaaaaaa'

const ENABLED_CONFIG: PublicOfficialAnalyticsConfig = {
  apiHost: '/ingest',
  enabled: true,
  projectKey: 'phc_test',
  uiHost: 'https://us.posthog.com',
}

const DISABLED_CONFIG: PublicOfficialAnalyticsConfig = {
  apiHost: null,
  enabled: false,
  projectKey: null,
  uiHost: null,
}

/**
 * 拦截配置接口。
 * @param config 返回的配置
 * @returns fetch 实现
 */
function stubConfig(config: PublicOfficialAnalyticsConfig) {
  const impl = vi.fn(async (input: RequestInfo | URL) => {
    if (String(input).endsWith('/api/site/analytics/config')) {
      return Response.json(config)
    }
    return new Response(null, { status: 404 })
  })
  vi.stubGlobal('fetch', impl)
  return impl
}

/**
 * 写入官网预览域名的访客 Cookie。
 */
function setVisitorCookie() {
  document.cookie = `noumi_visitor_id_preview=${VISITOR_ID}; Path=/`
}

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  clearOfficialFirstTouch()
  window.history.replaceState({}, '', '/')
  document.cookie = 'noumi_visitor_id_preview=; Path=/; Max-Age=0'
  document.cookie = 'noumi_visitor_id=; Path=/; Max-Age=0'
  setVisitorCookie()
  sdk.capture.mockReset()
  sdk.get_distinct_id.mockReset()
  sdk.get_distinct_id.mockReturnValue(VISITOR_ID)
  sdk.init.mockReset()
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

it('initializes posthog against the same-origin ingest path', async () => {
  const fetchImpl = stubConfig(ENABLED_CONFIG)

  render(
    <OfficialAnalyticsProvider>
      <div>Website</div>
    </OfficialAnalyticsProvider>,
  )

  await waitFor(() => expect(sdk.init).toHaveBeenCalledTimes(1))
  const [projectKey, options] = sdk.init.mock.calls[0]
  expect(projectKey).toBe('phc_test')
  expect(options).toMatchObject({
    advanced_disable_decide: true,
    api_host: '/ingest',
    autocapture: false,
    capture_pageleave: true,
    capture_pageview: 'history_change',
    cross_subdomain_cookie: false,
    disable_session_recording: true,
    disable_surveys: true,
    persistence: 'localStorage',
    persistence_name: 'noumi_website',
    person_profiles: 'always',
    ui_host: 'https://us.posthog.com',
  })
  expect(options.bootstrap).toEqual({ distinctID: VISITOR_ID, isIdentifiedID: false })

  await waitFor(() => expect(sdk.capture).toHaveBeenCalledWith('landing_page_viewed', {}))
  expect(sdk.capture.mock.calls.map(([eventName]) => eventName)).not.toContain('$pageview')
  expect(fetchImpl).toHaveBeenCalledWith(
    '/api/site/analytics/config',
    expect.objectContaining({ cache: 'no-store' }),
  )
})

it('does not initialize when analytics is disabled', async () => {
  const fetchImpl = stubConfig(DISABLED_CONFIG)

  render(
    <OfficialAnalyticsProvider>
      <div>Website</div>
    </OfficialAnalyticsProvider>,
  )

  await waitFor(() => expect(fetchImpl).toHaveBeenCalled())
  await act(async () => {})
  expect(sdk.init).not.toHaveBeenCalled()
  expect(sdk.capture).not.toHaveBeenCalled()
})

it('enriches SDK events without dropping SDK-owned fields', async () => {
  window.history.replaceState({}, '', '/?utm_source=linkedin&utm_medium=social&utm_campaign=q4')
  stubConfig(ENABLED_CONFIG)

  render(
    <OfficialAnalyticsProvider>
      <div>Website</div>
    </OfficialAnalyticsProvider>,
  )

  await waitFor(() => expect(sdk.init).toHaveBeenCalledTimes(1))
  const options = sdk.init.mock.calls[0][1]
  await waitFor(() => expect(options.sanitize_properties({}).device_fp).toBe('abcdef012345'))

  const libraryPage = { $pathname: '/resources' }
  expect(options.sanitize_properties(libraryPage)).toMatchObject({
    content_cluster: 'free_library',
    page_type: 'free_library',
    landing_page: '/',
  })
  const download = {
    content_cluster: 'architecture',
    page_type: 'free_resource',
    landing_page: '/resources',
    resource_id: 'solution-diagram',
    asset_subtype: 'drawio',
  }
  expect(options.sanitize_properties({ ...libraryPage, ...download })).toMatchObject(download)

  const enriched = options.sanitize_properties({
    $browser: 'Chrome',
    $browser_language: 'en-US',
    $current_url:
      'https://noumi.test/pricing?utm_source=linkedin&utm_medium=social&utm_campaign=q4',
    $pathname: '/pricing',
    $prev_pageview_max_scroll_percentage: 42,
    $referrer: 'https://www.google.com/search?q=noumi',
    gclid: 'test123',
  })

  expect(enriched).toMatchObject({
    $browser: 'Chrome',
    $browser_language: 'en-US',
    $prev_pageview_max_scroll_percentage: 42,
    $referrer: 'https://www.google.com',
    app_source: 'noumi-official',
    device_fp: 'abcdef012345',
    first_touch_campaign: 'q4',
    first_touch_landing_page: '/',
    first_touch_medium: 'social',
    first_touch_source: 'linkedin',
    gclid: 'test123',
    page_group: 'pricing',
    page_path: '/pricing',
    utm_campaign: 'q4',
    utm_medium: 'social',
    utm_source: 'linkedin',
    visitor_id: VISITOR_ID,
  })
})

it('adds attribution params with the SDK distinct id', async () => {
  window.history.replaceState({}, '', '/?utm_source=newsletter&utm_campaign=apollo')
  stubConfig(ENABLED_CONFIG)

  render(
    <OfficialAnalyticsProvider>
      <a
        data-analytics-cta-id="home_hero_try_free"
        data-analytics-event="official_cta_clicked"
        data-analytics-placement="hero"
        href="https://app.noumi.ai/auth"
        id="cta"
      >
        Try Noumi Free
      </a>
    </OfficialAnalyticsProvider>,
  )

  await waitFor(() => expect(sdk.init).toHaveBeenCalledTimes(1))
  const link = document.getElementById('cta') as HTMLAnchorElement
  act(() => {
    link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
  })

  const params = new URL(link.href).searchParams
  expect(params.get('posthog_anonymous_distinct_id')).toBe(VISITOR_ID)
  expect(params.get('visitor_id')).toBe(VISITOR_ID)
  expect(params.get('utm_source')).toBe('newsletter')
  expect(params.get('utm_campaign')).toBe('apollo')
  expect(params.get('first_touch_source')).toBe('newsletter')
  expect(params.get('official_cta_id')).toBe('home_hero_try_free')
  expect(params.get('source_surface')).toBe('official')
  expect(params.get('content_cluster')).toBe('home')
  expect(params.get('landing_page')).toBe('/')
  expect(sdk.capture).toHaveBeenCalledWith(
    'official_cta_clicked',
    expect.objectContaining({ cta_id: 'home_hero_try_free', placement: 'hero' }),
  )
  expect(
    sdk.capture.mock.calls.filter(([eventName]) => eventName === 'official_cta_clicked'),
  ).toHaveLength(1)
})

it.each([
  ['/compare', 'compare', 'comparison_index'],
  ['/compare/noumi-vs-chatgpt', 'compare', 'comparison_detail'],
  ['/contact', 'contact', 'contact'],
  ['/security', 'security', 'security'],
  ['/faqs', 'faqs', 'faqs'],
  ['/blog/test-article', 'blog', 'blog_post'],
  ['/privacy', 'legal', 'legal'],
  ['/use-cases/journalist', 'use-cases', 'role_use_case'],
  ['/features', 'features', 'feature_hub'],
  ['/features/autonomous-execution', 'features', 'feature_detail'],
  ['/features/persistent-memory', 'features', 'feature_detail'],
  ['/features/self-evolving-skills', 'features', 'feature_detail'],
  ['/resources', 'free_library', 'free_library'],
  ['/resources/account-research-brief-for-a-first-sales-call', 'discovery-qualification', 'free_resource'],
  ['/use-cases-library/battlecard', 'presales_use_cases', 'use_case_detail'],
  ['/use-cases-library/diagrams', 'presales_use_cases', 'use_case_category'],
  ['/use-cases', 'presales_use_cases', 'presales_playbook'],
])('keeps page attribution on a shared product CTA from %s', async (path, cluster, type) => {
  window.history.replaceState({}, '', path + '?utm_source=partner')
  stubConfig(ENABLED_CONFIG)
  render(
    <OfficialAnalyticsProvider>
      {type === 'free_resource' && (
        <main data-free-library="detail" data-scenario={cluster} data-resource-slug="brief" />
      )}
      <a
        href="https://app.noumi.ai/auth?utm_campaign=original"
        data-analytics-event="official_cta_clicked"
        data-analytics-cta-id="home_header_try_free"
        id="shared-cta"
      >
        Try Noumi Free
      </a>
    </OfficialAnalyticsProvider>,
  )
  await waitFor(() => expect(sdk.init).toHaveBeenCalledTimes(1))
  const link = document.getElementById('shared-cta') as HTMLAnchorElement
  act(() => {
    link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
  })
  const params = new URL(link.href).searchParams
  expect(params.get('landing_page')).toBe(path)
  expect(params.get('content_cluster')).toBe(cluster)
  expect(params.get('page_type')).toBe(type)
  expect(params.get('utm_source')).toBe('partner')
  expect(params.get('utm_campaign')).toBe('original')
  expect(params.get('official_cta_id')).toBe('home_header_try_free')
  expect(sdk.capture.mock.calls.filter(([name]) => name === 'official_cta_clicked')).toHaveLength(1)
})

it('tracks product links that have no analytics markup', async () => {
  stubConfig(ENABLED_CONFIG)

  render(
    <OfficialAnalyticsProvider>
      <footer>
        <a href="https://app.noumi.ai/auth" id="plain-cta">
          Get started
        </a>
      </footer>
    </OfficialAnalyticsProvider>,
  )

  await waitFor(() => expect(sdk.init).toHaveBeenCalledTimes(1))
  const link = document.getElementById('plain-cta') as HTMLAnchorElement
  act(() => {
    link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
  })

  expect(sdk.capture).toHaveBeenCalledWith('official_cta_clicked', {
    placement: 'footer',
    source_path: '/',
    clicked_at: expect.stringMatching(isoTimestamp),
    target_path: '/auth',
  })
  expect(new URL(link.href).searchParams.get('source_surface')).toBe('official')
})

const isoTimestamp = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/

it('labels one event per playable demo or attributed try link, including nested SVG clicks', async () => {
  window.history.replaceState({}, '', '/use-cases-library/battlecard?utm_source=demo')
  stubConfig(ENABLED_CONFIG)
  const tryHref = 'https://app.noumi.ai/auth'
  const demo = (playing: boolean) => (
    <OfficialAnalyticsProvider>
      <main data-case-slug="battlecard">
        <CaseDemoHeader
          intro={{ heading: 'Battlecard', introduction: 'Example', tryHref }}
          demoId="example"
          onPlay={() => {}}
          playLabel={playing ? 'Playing…' : 'Play'}
          playDisabled={playing}
        />
        <CaseTryLink placement="workflow" href={tryHref} />
      </main>
    </OfficialAnalyticsProvider>
  )
  const { container, rerender } = render(demo(false))
  await waitFor(() => expect(sdk.init).toHaveBeenCalledTimes(1))
  const click = (element: Element) => {
    element.addEventListener('click', (event) => event.preventDefault(), { once: true })
    element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
  }
  act(() => click(container.querySelector('button svg')!))
  rerender(demo(true))
  act(() => click(container.querySelector('button svg')!))
  const links = [...container.querySelectorAll<HTMLAnchorElement>('main a')]
  act(() => links.forEach((link) => click(link.querySelector('path')!)))
  const events = sdk.capture.mock.calls.filter(([name]) => name === 'official_cta_clicked')
  expect(events.map(([, e]) => [e.action, e.cta_id, e.placement])).toEqual([
    ['play', 'usecase_play_hero', 'hero'],
    ['try_in_noumi', 'usecase_try_in_noumi_hero', 'hero'],
    ['try_in_noumi', 'usecase_try_in_noumi_workflow', 'workflow'],
  ])
  for (const [, e] of events) {
    expect(e).toMatchObject({
      case_id: 'battlecard',
      clicked_at: expect.stringMatching(isoTimestamp),
      source_path: '/use-cases-library/battlecard',
    })
  }
  links.forEach((link, i) => {
    const params = new URL(link.href).searchParams
    expect(params.get('official_cta_id')).toBe(events[i + 1][1].cta_id)
    expect(params.get('utm_source')).toBe('demo')
    expect(params.get('visitor_id')).toBe(VISITOR_ID)
  })
})

it('keeps early, non-navigating downloads separate by resource, file and button', async () => {
  window.history.replaceState({}, '', '/resources?q=private')
  stubConfig(ENABLED_CONFIG)
  const placements = ['card', 'detail', 'example', 'file', 'workflow'] as const
  const { container } = render(
    <OfficialAnalyticsProvider>
      {placements.map((placement) => (
        <ResourceAction
          key={placement}
          placement={placement}
          action="download"
          item={{ slug: 'research', stage: 'discovery', format: 'Skill' }}
          href={'/assets/free-library/research/' + (placement === 'example' ? 'example.docx' : 'research.zip') + '?test=private'}
        >
          <svg />
        </ResourceAction>
      ))}
    </OfficialAnalyticsProvider>,
  )
  const links = container.querySelectorAll('a[download]')
  expect(links).toHaveLength(placements.length)
  act(() => links.forEach((link) => {
    link.addEventListener('click', (event) => event.preventDefault(), { once: true })
    link.querySelector('svg')!.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
  }))
  expect(sdk.init).not.toHaveBeenCalled()
  await waitFor(() => expect(sdk.init).toHaveBeenCalledTimes(1))
  const events = sdk.capture.mock.calls.filter(([name]) => name === 'free_resource_download_requested')
  expect(events).toHaveLength(placements.length)
  expect(JSON.stringify(events)).not.toContain('private')
  placements.forEach((placement, i) => {
    expect(events[i][1]).toMatchObject({
      resource_id: 'research',
      asset_id: placement === 'example' ? 'example.docx' : 'research.zip',
      clicked_at: expect.stringMatching(isoTimestamp),
      source_path: '/resources',
      action: 'download',
      content_cluster: 'discovery',
      placement,
      cta_id: 'free_resource_download_' + placement,
    })
  })
})

it('separates five download dialog actions without counting retries, auto-close or email values', async () => {
  window.history.replaceState({}, '', '/resources?secret=private')
  const requests = stubConfig(ENABLED_CONFIG)
  const onAction = vi.fn()
  const proto = HTMLDialogElement.prototype
  const original = Object.getOwnPropertyDescriptors(proto)
  // jsdom lacks the native dialog methods. Browser close events are queued.
  Object.defineProperties(proto, {
    showModal: { configurable: true, value(this: HTMLDialogElement) { this.open = true } },
    close: { configurable: true, value(this: HTMLDialogElement) {
      if (!this.open) return
      this.open = false
      queueMicrotask(() => this.dispatchEvent(new Event('close')))
    } },
  })
  const preventFileNavigation = (event: MouseEvent) => {
    if ((event.target as Element).closest('a[download]')) event.preventDefault()
  }
  document.addEventListener('click', preventFileNavigation)
  try {
    const { container } = render(
      <OfficialAnalyticsProvider>
        <React.StrictMode>
          <ResourceAction action="download" placement="detail" onAction={onAction}
            item={{ slug: 'research', stage: 'discovery', format: 'Skill' }}
            href="/assets/free-library/research/guide.zip?source=private">
            Download
          </ResourceAction>
        </React.StrictMode>
      </OfficialAnalyticsProvider>,
    )
    await waitFor(() => expect(sdk.init).toHaveBeenCalledTimes(1))
    const rows = () => sdk.capture.mock.calls
      .filter(([name]) => name === 'free_resource_download_requested')
      .map(([, props]) => props)
    const click = async (selector: string) => {
      await act(async () => { document.querySelector<HTMLElement>(selector)!.click() })
    }
    const open = async () => {
      await act(async () => { container.querySelector('a')!.click() })
    }
    await open()
    await click('dialog .fl-download-close')
    await open()
    await click('dialog a.fl-btn-secondary')
    expect(requests.mock.calls.filter(([path]) => String(path).endsWith('/library-subscriptions'))).toHaveLength(0)
    await open()
    await click('dialog button[type="submit"]')
    expect(onAction).toHaveBeenCalledTimes(1)
    document.querySelector<HTMLInputElement>('dialog input')!.value = 'private@example.org'
    requests.mockResolvedValueOnce(new Response(null, { status: 503 }))
    await click('dialog button[type="submit"]')
    expect(document.querySelector('dialog [role="alert"]')).toBeTruthy()
    expect(rows().some(p => p.action === 'subscribe_success')).toBe(false)
    requests.mockResolvedValueOnce(new Response(null, { status: 204 }))
    await click('dialog button[type="submit"]')
    await click('dialog .fl-download-close')
    expect(onAction).toHaveBeenCalledTimes(2)
    expect(rows().map(p => [p.cta_id, p.action])).toEqual([
      ['free_resource_download_view', 'view'],
      ['free_resource_download_close', 'close'],
      ['free_resource_download_view', 'view'],
      ['free_resource_download_only', 'download'],
      ['free_resource_download_view', 'view'],
      ['free_resource_download_subscribe', 'invalid_email'],
      ['free_resource_download_subscribe', 'download'],
      ['free_resource_download_subscribe_success', 'subscribe_success'],
    ])
    expect(JSON.stringify(rows())).not.toContain('private')
    for (const row of rows()) {
      expect(row).toMatchObject({ resource_id: 'research', asset_id: 'guide.zip', placement: 'detail' })
    }
  } finally {
    cleanup()
    document.removeEventListener('click', preventFileNavigation)
    for (const key of ['showModal', 'close'] as const) {
      if (original[key]) Object.defineProperty(proto, key, original[key])
      else Reflect.deleteProperty(proto, key)
    }
  }
})

it('attributes companion_file and share_link visits across PostHog and GA4 without leaking arbitrary params', async () => {
  window.history.replaceState(
    {},
    '',
    '/resources/azure-api-management-gateway-review-checklist?src=companion_file&email=private@example.com',
  )
  stubConfig(ENABLED_CONFIG)
  const { container } = render(
    <OfficialAnalyticsProvider>
      <main
        data-free-library="detail"
        data-resource-slug="azure-api-management-gateway-review-checklist"
        data-scenario="integration-api-migration"
      >
        <ResourceAction
          placement="companion"
          action="download"
          item={{
            slug: 'azure-api-management-gateway-review-checklist',
            stage: 'integration-api-migration',
            format: 'XLSX',
          }}
          href="/assets/free-library/azure-api-management-gateway-review-checklist/Noumi-Azure-APIM-Readiness-Review-Worked-Example.xlsx"
        >
          Noumi example (XLSX)
        </ResourceAction>
      </main>
    </OfficialAnalyticsProvider>,
  )
  await waitFor(() => expect(sdk.init).toHaveBeenCalledTimes(1))
  const link = container.querySelector('a[download]')!
  link.addEventListener('click', (event) => event.preventDefault(), { once: true })
  act(() => {
    link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
  })
  const downloadEvent = sdk.capture.mock.calls.find(
    ([name]) => name === 'free_resource_download_requested',
  )
  expect(downloadEvent?.[1]).toMatchObject({
    resource_id: 'azure-api-management-gateway-review-checklist',
    resource_source: 'companion_file',
    asset_subtype: 'XLSX',
    asset_id: 'Noumi-Azure-APIM-Readiness-Review-Worked-Example.xlsx',
    placement: 'companion',
    cta_id: 'free_resource_download_companion',
  })
  const sanitize = sdk.init.mock.calls[0][1].sanitize_properties as (
    props: Record<string, unknown>,
  ) => Record<string, unknown>
  const enriched = sanitize({
    $pathname: '/resources/azure-api-management-gateway-review-checklist',
    $current_url:
      'http://localhost/resources/azure-api-management-gateway-review-checklist?src=companion_file&email=private@example.com',
  })
  expect(enriched).toMatchObject({
    first_touch_source: 'free_library_share',
    first_touch_medium: 'companion_file',
    first_touch_landing_page: '/resources/azure-api-management-gateway-review-checklist',
    resource_source: 'companion_file',
    utm_source: 'free_library_share',
    utm_medium: 'companion_file',
  })
  const dataLayer = (window as unknown as { dataLayer?: unknown[] }).dataLayer || []
  const ga4PageViews = dataLayer.filter(
    (entry: unknown) => Array.isArray(entry) && entry[0] === 'event' && entry[1] === 'page_view',
  ) as unknown[][]
  const latestPageView = ga4PageViews.at(-1)?.[2] as { page_location?: string } | undefined
  expect(latestPageView?.page_location).toContain('?src=companion_file')
  expect(latestPageView?.page_location).not.toContain('private@example.com')
})
