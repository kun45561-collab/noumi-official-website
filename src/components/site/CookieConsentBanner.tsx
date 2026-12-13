'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'

import {
  COOKIE_CONSENT_ACCEPT_ALL,
  COOKIE_CONSENT_NECESSARY_ONLY,
  readStoredConsent,
  writeStoredConsent,
  type CookieConsentChoice,
} from '@/lib/site/consent'

/** 横幅收起动画时长，需与 CSS transition 保持一致。 */
const COOKIE_CONSENT_EXIT_MS = 240

/**
 * Cookie 管理底部横幅。
 * @returns 未确认时展示的全站 cookie 偏好管理 UI
 */
export function CookieConsentBanner() {
  const banner = useRef<HTMLElement>(null)
  const [isVisible, setIsVisible] = useState(false)
  const [isLeaving, setIsLeaving] = useState(false)

  useEffect(() => {
    const storedConsent = readStoredConsent()

    if (!storedConsent) {
      setIsVisible(true)
    }
  }, [])

  // Reserve exactly the space the fixed panel covers at the end of the document.
  useEffect(() => {
    const element = banner.current
    if (!isVisible || !element) return

    const root = document.documentElement
    const measure = () => root.style.setProperty('--consent-height', `${element.offsetHeight}px`)
    measure()
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure)
    observer?.observe(element, { box: 'border-box' })
    return () => {
      observer?.disconnect()
      root.style.removeProperty('--consent-height')
    }
  }, [isVisible])

  useEffect(() => {
    if (!isLeaving) {
      return
    }

    const timeoutId = window.setTimeout(() => {
      setIsVisible(false)
      setIsLeaving(false)
    }, COOKIE_CONSENT_EXIT_MS)

    return () => window.clearTimeout(timeoutId)
  }, [isLeaving])

  /**
   * 保存当前偏好并关闭横幅。
   * @param consent 用户选择的 cookie 偏好
   */
  function commitConsent(consent: CookieConsentChoice) {
    if (isLeaving) return
    writeStoredConsent(consent.locale, consent.productLogin, consent.analytics)
    setIsLeaving(true)
  }

  if (!isVisible) {
    return null
  }

  return (
    <section
      aria-label="Cookie preferences"
      className="cookie-consent"
      inert={isLeaving}
      ref={banner}
      data-state={isLeaving ? 'leaving' : 'entering'}
    >
      <div className="cookie-consent__panel">
        <div className="cookie-consent__copy">
          <h2>
            <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path
                d="M20.9 11.5A9 9 0 1 1 12.5 3a4 4 0 0 0 4.8 4.5 3.4 3.4 0 0 0 3.6 4Z"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              <g fill="currentColor">
                <circle cx="8.3" cy="10" r="1.2" />
                <circle cx="10" cy="15.8" r="1.2" />
                <circle cx="15.1" cy="13" r="1" />
                <circle cx="18.3" cy="3.5" r="1.2" />
                <circle cx="21.5" cy="7.1" r=".9" />
              </g>
            </svg>
            Cookie preferences
          </h2>
          <p>
            Essential cookies and basic analytics stay on. Choose Agree to save preferences and
            allow session replay.{' '}
            <Link href="/privacy" prefetch={false}>
              Privacy policy
            </Link>
          </p>
        </div>

        <div className="cookie-consent__actions">
          <button
            className="cookie-consent__button cookie-consent__button--ghost"
            onClick={() => commitConsent(COOKIE_CONSENT_NECESSARY_ONLY)}
            type="button"
          >
            Necessary only
          </button>
          <button
            className="cookie-consent__button cookie-consent__button--solid"
            onClick={() => commitConsent(COOKIE_CONSENT_ACCEPT_ALL)}
            type="button"
          >
            Agree
          </button>
        </div>
      </div>
    </section>
  )
}
