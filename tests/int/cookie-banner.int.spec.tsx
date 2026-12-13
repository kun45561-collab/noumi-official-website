import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CookieConsentBanner } from '@/components/site/CookieConsentBanner'
import { COOKIE_CONSENT_CHANGE_EVENT, readStoredConsent } from '@/lib/site/consent'

describe('Cookie preferences banner', () => {
  beforeEach(() => {
    window.localStorage.clear()
    vi.useFakeTimers()
  })

  afterEach(() => {
    cleanup()
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it.each([
    ['Necessary only', false],
    ['Agree', true],
  ] as const)('persists %s once and releases the footer on dismissal', (label, enabled) => {
    const changed = vi.fn()
    window.addEventListener(COOKIE_CONSENT_CHANGE_EVENT, changed)
    try {
      const banner = render(<CookieConsentBanner />)
      expect(banner.getByRole('link', { name: 'Privacy policy' }).getAttribute('href')).toBe('/privacy')
      fireEvent.click(banner.getByRole('button', { name: label }))
      expect(changed).toHaveBeenCalledTimes(1)
      expect(readStoredConsent()).toMatchObject({
        locale: enabled,
        analytics: enabled,
        productLogin: true,
        version: 3,
      })
      act(() => { vi.advanceTimersByTime(300) })
      expect(banner.queryByRole('region')).toBeNull()
      expect(document.documentElement.style.getPropertyValue('--consent-height')).toBe('')
      banner.unmount()
      expect(render(<CookieConsentBanner />).queryByRole('region')).toBeNull()
    } finally {
      window.removeEventListener(COOKIE_CONSENT_CHANGE_EVENT, changed)
    }
  })

  it('tracks the actual panel height as the viewport and text change', () => {
    let measure: () => void = vi.fn()
    const disconnect = vi.fn()
    vi.stubGlobal('ResizeObserver', class {
      constructor(resize: () => void) {
        measure = resize
      }
      observe() {}
      disconnect = disconnect
    })
    const height = vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(206)
    const banner = render(<CookieConsentBanner />)
    const root = document.documentElement.style
    expect(root.getPropertyValue('--consent-height')).toBe('206px')
    height.mockReturnValue(240)
    measure()
    expect(root.getPropertyValue('--consent-height')).toBe('240px')
    banner.unmount()
    expect(disconnect).toHaveBeenCalled()
    expect(root.getPropertyValue('--consent-height')).toBe('')
  })
})
