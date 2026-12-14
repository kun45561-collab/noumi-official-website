import { describe, expect, it } from 'vitest'
import { runInNewContext } from 'node:vm'

import {
  buildOfficialAttributionProperties,
  buildOfficialGoogleTagBootstrapScript,
  buildOfficialGoogleTagConsentPayload,
  buildOfficialGoogleTagPageViewPayload,
  buildOfficialOutboundAttributionParams,
  buildPublicOfficialAnalyticsConfig,
  normalizeOfficialPagePath,
  officialPageGroup,
  OFFICIAL_GOOGLE_TAG_BOOTSTRAP_FLAG,
  OFFICIAL_GOOGLE_TAG_ID,
  parseOfficialResourceSource,
  sanitizeOfficialAnalyticsProperties,
} from '@/lib/site/analytics'

describe('official analytics helpers', () => {
  it('keeps public Free Library paths and strips search terms before attribution', () => {
    expect(normalizeOfficialPagePath('/resources?q=private')).toBe('/resources')
    expect(normalizeOfficialPagePath('/resources/ai-skills?page=2')).toBe('/resources/ai-skills')
    expect(officialPageGroup('/resources/roi-calculator')).toBe('resources')
    expect(normalizeOfficialPagePath('/resources/private/123')).toBe('/other')
  })

  it('initializes consent before starting GTM and preserves the shared data layer', () => {
    const existingEvent = { event: 'existing' }
    const browser = { dataLayer: [existingEvent] as unknown[] }
    runInNewContext(buildOfficialGoogleTagBootstrapScript(), { window: browser })
    expect(browser.dataLayer[0]).toBe(existingEvent)
    const commands = browser.dataLayer
      .slice(1, 4)
      .map((entry) => Array.from(entry as ArrayLike<unknown>))
    // 站点分析不再以 cookie 同意为前提，默认即授权 analytics_storage。
    expect(commands[0]).toMatchObject(['consent', 'default', { analytics_storage: 'granted' }])
    expect(commands[1][0]).toBe('js')
    expect(browser.dataLayer[4]).toMatchObject({ event: 'gtm.js', 'gtm.start': expect.any(Number) })
  })

  it('uses the official GA4 measurement id', () => {
    expect(OFFICIAL_GOOGLE_TAG_ID).toBe('G-TJBXDRBMVM')
  })

  it('builds the GA4 bootstrap script with initialization commands', () => {
    const script = buildOfficialGoogleTagBootstrapScript()

    expect(script).toContain('window.dataLayer = window.dataLayer || []')
    expect(script).toContain('window.gtag = window.gtag || function gtag()')
    expect(script).toContain("window.gtag('js', new Date())")
    expect(script).toContain(`window.gtag('config', "${OFFICIAL_GOOGLE_TAG_ID}"`)
    expect(script).toContain('send_page_view: false')
    expect(script).toContain(OFFICIAL_GOOGLE_TAG_BOOTSTRAP_FLAG)
  })

  it('exposes the public write key and same-origin ingest path', () => {
    expect(
      buildPublicOfficialAnalyticsConfig({ enabledEnv: 'true', projectKey: 'phc_test_key' }),
    ).toEqual({
      apiHost: '/ingest',
      enabled: true,
      projectKey: 'phc_test_key',
      uiHost: 'https://us.posthog.com',
    })
    expect(
      buildPublicOfficialAnalyticsConfig({ enabledEnv: 'false', projectKey: 'phc_test_key' }),
    ).toEqual({ apiHost: null, enabled: false, projectKey: null, uiHost: null })
    expect(buildPublicOfficialAnalyticsConfig({ enabledEnv: 'true', projectKey: '  ' })).toEqual({
      apiHost: null,
      enabled: false,
      projectKey: null,
      uiHost: null,
    })
  })

  it('normalizes official page paths and rejects private routes', () => {
    expect(normalizeOfficialPagePath('/pricing/?utm_source=x#top')).toBe('/pricing')
    expect(normalizeOfficialPagePath('/blog/some-post')).toBe('/blog/some-post')
    expect(normalizeOfficialPagePath('//features//')).toBe('/features')
    expect(normalizeOfficialPagePath('/admin')).toBe('/other')
    expect(normalizeOfficialPagePath('/blog/../../etc')).toBe('/other')
    expect(normalizeOfficialPagePath('/blog/Some_Post')).toBe('/other')
    expect(officialPageGroup('/privacy')).toBe('legal')
    expect(officialPageGroup('/use-cases/foo')).toBe('use-cases')
    expect(officialPageGroup('/')).toBe('home')
  })

  it('drops unsafe properties and keeps only the allowlist', () => {
    expect(
      sanitizeOfficialAnalyticsProperties(
        {
          cta_id: ' home_hero_try_free ',
          email: 'user@example.com',
          page_path: '/invite/?utm_source=ad#top',
          prompt: 'do not send',
          referrer_origin: 'https://example.com/search?q=noumi',
          target_path: 'https://app.noumi.ai/auth?invite=1',
        },
        'https://app.noumi.ai',
      ),
    ).toEqual({
      cta_id: 'home_hero_try_free',
      page_path: '/invite',
      referrer_origin: 'https://example.com',
      target_path: '/auth',
    })
  })

  it('builds privacy-safe GA4 page view payloads', () => {
    expect(
      buildOfficialGoogleTagPageViewPayload({
        baseUrl: 'https://app.noumi.ai',
        pathname: '/invite/?email=user@example.com#top',
        search: '?utm_source=newsletter&utm_medium=email&email=user@example.com',
        title: ' Invite Noumi ',
      }),
    ).toEqual({
      page_location: 'https://app.noumi.ai/invite?utm_source=newsletter&utm_medium=email',
      page_path: '/invite',
      page_title: 'Invite Noumi',
    })
  })

  it('always grants analytics storage while keeping ad signals denied', () => {
    expect(buildOfficialGoogleTagConsentPayload()).toEqual({
      ad_personalization: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      analytics_storage: 'granted',
    })
  })

  it('carries first-touch attribution and standard UTM keys to the product site', () => {
    expect(
      Object.fromEntries(
        buildOfficialOutboundAttributionParams({
          anonymousDistinctId: ' 0193f5e0-visitor ',
          baseUrl: 'https://app.noumi.ai',
          ctaId: ' invite_register_link ',
          firstTouch: {
            captured_at: '2026-11-19T00:00:00.000Z',
            landing_page: '/invite',
            referrer_origin: 'https://google.com',
            utm_campaign: 'spring',
            utm_content: 'hero',
            utm_medium: 'email',
            utm_source: 'newsletter',
          },
          visitorId: '0193f5e0-1111-4111-8111-aaaaaaaaaaaa',
        }),
      ),
    ).toEqual({
      first_touch_campaign: 'spring',
      first_touch_content: 'hero',
      first_touch_landing_page: '/invite',
      first_touch_medium: 'email',
      first_touch_referrer_origin: 'https://google.com',
      first_touch_source: 'newsletter',
      official_cta_id: 'invite_register_link',
      posthog_anonymous_distinct_id: '0193f5e0-visitor',
      source_surface: 'official',
      utm_campaign: 'spring',
      utm_content: 'hero',
      utm_medium: 'email',
      utm_source: 'newsletter',
      visitor_id: '0193f5e0-1111-4111-8111-aaaaaaaaaaaa',
    })
  })

  it('recognizes allowlisted Free Library referral sources and strips arbitrary src values', () => {
    expect(parseOfficialResourceSource('?src=share_link')).toBe('share_link')
    expect(parseOfficialResourceSource('?src=companion_file&email=test@example.com')).toBe(
      'companion_file',
    )
    expect(parseOfficialResourceSource('?src=untrusted_value')).toBe('')

    expect(
      buildOfficialAttributionProperties(null, {
        baseUrl: 'https://noumi.ai',
        search: '?src=companion_file',
      }),
    ).toEqual({
      resource_source: 'companion_file',
      utm_medium: 'companion_file',
      utm_source: 'free_library_share',
    })

    expect(
      buildOfficialGoogleTagPageViewPayload({
        baseUrl: 'https://noumi.ai',
        pathname: '/resources/azure-api-management-gateway-review-checklist',
        search: '?src=share_link&email=private@example.com',
        title: 'Azure API Management Checklist Template (Excel) — Noumi',
      }),
    ).toEqual({
      page_location:
        'https://noumi.ai/resources/azure-api-management-gateway-review-checklist?src=share_link',
      page_path: '/resources/azure-api-management-gateway-review-checklist',
      page_title: 'Azure API Management Checklist Template (Excel) — Noumi',
    })

    expect(
      buildOfficialGoogleTagPageViewPayload({
        baseUrl: 'https://noumi.ai',
        pathname: '/resources/azure-api-management-gateway-review-checklist',
        search: '?src=arbitrary_param',
        title: 'Azure API Management Checklist Template (Excel) — Noumi',
      }).page_location,
    ).toBe('https://noumi.ai/resources/azure-api-management-gateway-review-checklist')
  })
})
