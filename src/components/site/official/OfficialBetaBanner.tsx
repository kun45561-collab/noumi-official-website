'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { bannerStyle, matchesBanner, type BannerFeed } from '@/lib/site/banner'
import { COOKIE_CONSENT_CHANGE_EVENT, readStoredConsent } from '@/lib/site/consent'
import { useOfficialAnalytics } from '../OfficialAnalyticsProvider'
import styles from './CampaignBanner.module.css'

function recordMetric(id: number, createdAt: string, event: 'view' | 'click') {
  if (
    ['local', 'staging'].includes(process.env.NEXT_PUBLIC_APP_ENV || '') ||
    !readStoredConsent()?.analytics
  )
    return
  void fetch('/api/site/banners/metrics', {
    method: 'POST',
    keepalive: true,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, createdAt, event }),
  }).catch(() => {})
}
const campaignKey = (item: { id: number; createdAt: string }) => item.id + ':' + item.createdAt
const dismissKey = (id: string) => 'noumi:banner:closed:' + id
function wasClosed(id: string) {
  try {
    return window.localStorage.getItem(dismissKey(id)) === '1'
  } catch {
    return false
  }
}

export function OfficialBetaBanner({ initial }: { initial: BannerFeed }) {
  const pathname = usePathname() || '/'
  const { capture } = useOfficialAnalytics()
  const [feed, setFeed] = useState(initial)
  const [now, setNow] = useState(initial.generatedAt)
  const [closed, setClosed] = useState<string[]>([])
  const [ready, setReady] = useState(false)
  const [consent, setConsent] = useState(false)
  useEffect(() => {
    const sync = () => setConsent(readStoredConsent()?.analytics === true)
    sync()
    window.addEventListener(COOKIE_CONSENT_CHANGE_EVENT, sync)
    return () => window.removeEventListener(COOKIE_CONSENT_CHANGE_EVENT, sync)
  }, [])
  const seen = useRef('')
  const winner = feed.items.find((item) => matchesBanner(item, pathname, now))
  const visible =
    winner && !(winner.dismissible && closed.includes(campaignKey(winner))) ? winner : null

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    let cancelled = false
    let current = initial
    let pending = false
    const controller = new AbortController()
    function sync() {
      if (cancelled) return
      clearTimeout(timer)
      const time = Date.now()
      setClosed((previous) =>
        Array.from(new Set([...previous, ...current.items.map(campaignKey).filter(wasClosed)])),
      )
      setFeed(current)
      setNow(time)
      setReady(true)
      const next = Math.min(
        current.nextAt ?? Infinity,
        ...current.items.map((b) => (b.endsAt ? Date.parse(b.endsAt) : Infinity)),
      )
      const delay = next <= time ? 60000 : Math.min(60000, next - time + 150)
      timer = setTimeout(refresh, delay)
    }
    async function refresh() {
      if (cancelled || pending || document.hidden) return
      pending = true
      clearTimeout(timer)
      setNow(Date.now())
      try {
        const response = await fetch('/api/site/banners', {
          cache: 'no-store',
          signal: controller.signal,
        })
        if (response.ok) current = await response.json()
      } catch {
        /* Keep the last schedule during a temporary network failure. */
      } finally {
        pending = false
        sync()
      }
    }
    sync()
    // A cached HTML snapshot may predate a newly published campaign.
    if (Date.now() - initial.generatedAt > 5000) void refresh()
    document.addEventListener('visibilitychange', refresh)
    return () => {
      cancelled = true
      clearTimeout(timer)
      controller.abort()
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [initial])

  const id = visible?.id
  const createdAt = visible?.createdAt
  useEffect(() => {
    if (!consent || !ready || !id || !createdAt) {
      seen.current = ''
      return
    }
    const key = id + ':' + createdAt + ':' + pathname
    if (seen.current === key) return
    seen.current = key
    recordMetric(id, createdAt, 'view')
    capture('banner_viewed', { banner_id: String(id), page_path: pathname })
  }, [capture, id, createdAt, pathname, ready, consent])

  if (!visible) return null
  const { backgroundColor, color } = bannerStyle(visible.color)
  const props = { banner_id: String(visible.id), page_path: pathname }
  return (
    <aside className={styles.bar} style={{ backgroundColor, color }} aria-label="Announcement">
      <div>
        <span className={styles.full}>{visible.message}</span>
        <span className={styles.short}>{visible.mobileMessage?.trim() || visible.message}</span>
        {visible.href && visible.cta && (
          <a
            href={visible.href}
            onClick={() => {
              recordMetric(visible.id, visible.createdAt, 'click')
              if (consent) capture('banner_clicked', props)
            }}
          >
            {visible.cta} <span aria-hidden="true">→</span>
          </a>
        )}
      </div>
      {visible.dismissible && (
        <button
          type="button"
          aria-label="Dismiss announcement"
          onClick={() => {
            setClosed((prev) => [...prev, campaignKey(visible)])
            try {
              window.localStorage.setItem(dismissKey(campaignKey(visible)), '1')
            } catch {
              /* Session-only when storage is blocked. */
            }
            if (consent) capture('banner_dismissed', props)
          }}
        >
          ×
        </button>
      )}
    </aside>
  )
}
