'use client'

import { useEffect, useLayoutEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { COOKIE_CONSENT_CHANGE_EVENT, readStoredConsent } from '@/lib/site/consent'
import type { OfficialRecorder } from '@/lib/site/replay/recorder'

/** 公开布局中单独控制录制，配置或 SDK 未完成时撤回同意也不会启动采集。 */
export function OfficialReplayController(): null {
  const pathname = usePathname()
  const recorder = useRef<OfficialRecorder | null>(null)
  useEffect(() => {
    let disposed = false
    let pending: AbortController | null = null
    const sync = async () => {
      if (recorder.current) {
        recorder.current.sync()
        return
      }
      if (readStoredConsent()?.analytics !== true) {
        pending?.abort()
        pending = null
        return
      }
      if (disposed || pending) return
      const request = new AbortController()
      pending = request
      const canceled = () =>
        disposed || request.signal.aborted || readStoredConsent()?.analytics !== true
      try {
        const [response, { OfficialRecorder, replayConfigSchema }] = await Promise.all([
          fetch('/api/site/replay/config', { cache: 'no-store', signal: request.signal }),
          import('@/lib/site/replay/recorder'),
        ])
        if (!response.ok || canceled()) return
        const config = replayConfigSchema.parse(await response.json())
        if (!config.enabled || !config.publicKey || canceled()) return
        const client = await import('@rrweb/browser-client')
        if (canceled()) return
        recorder.current = new OfficialRecorder(client, config)
        recorder.current.sync()
      } catch {
        /* 采集不可用不影响页面。 */
      } finally {
        if (pending === request) pending = null
      }
    }
    const activity = () => recorder.current?.observePage()
    void sync()
    window.addEventListener(COOKIE_CONSENT_CHANGE_EVENT, sync)
    window.addEventListener('storage', sync)
    document.addEventListener('pointerdown', activity, { passive: true })
    document.addEventListener('keydown', activity, { passive: true })
    document.addEventListener('visibilitychange', activity)
    return () => {
      disposed = true
      pending?.abort()
      recorder.current?.dispose()
      recorder.current = null
      window.removeEventListener(COOKIE_CONSENT_CHANGE_EVENT, sync)
      window.removeEventListener('storage', sync)
      document.removeEventListener('pointerdown', activity)
      document.removeEventListener('keydown', activity)
      document.removeEventListener('visibilitychange', activity)
    }
  }, [])
  useLayoutEffect(() => {
    recorder.current?.observePage()
  }, [pathname])
  // 在 DOM commit 后、MutationObserver 交付前停录，避免把排除页面的首帧带入录制。
  useLayoutEffect(() => () => recorder.current?.dispose(), [])
  return null
}
