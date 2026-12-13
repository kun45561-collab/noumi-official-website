'use client'

import type { ComponentProps } from 'react'
import { useEffect, useRef, useState } from 'react'
import { LibraryCardGrid } from './LibraryCardGrid'

const endpoint = '/api/site/use-case-views'
const viewRecorded = 'noumi:use-case-view-recorded'

type ViewCounts = {
  counts: Partial<Record<string, number>>
  isPreview: boolean
}

export function CountedLibraryCards(props: ComponentProps<typeof LibraryCardGrid>) {
  const [views, setViews] = useState<ViewCounts>()

  useEffect(() => {
    let controller: AbortController | undefined

    async function refresh() {
      controller?.abort()
      const { signal } = (controller = new AbortController())
      try {
        const response = await fetch(endpoint, { cache: 'no-store', signal })
        if (!response.ok) return
        const latest: ViewCounts = await response.json()
        if (!signal.aborted) setViews(latest)
      } catch {
        // The cards remain usable if the live counts are unavailable.
      }
    }

    function onVisibilityChange() {
      if (document.visibilityState === 'visible') void refresh()
    }

    function onPageShow(event: PageTransitionEvent) {
      if (event.persisted) void refresh()
    }

    void refresh()
    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('pageshow', onPageShow)
    window.addEventListener(viewRecorded, refresh)
    return () => {
      controller?.abort()
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('pageshow', onPageShow)
      window.removeEventListener(viewRecorded, refresh)
    }
  }, [])

  return <LibraryCardGrid {...props} viewCounts={views?.counts} previewCounts={views?.isPreview} />
}

export function RecordLibraryView({ slug }: { slug: string }): null {
  const attempted = useRef(false)

  useEffect(() => {
    function record() {
      if (attempted.current || document.visibilityState !== 'visible') return
      attempted.current = true
      void fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug }),
        keepalive: true,
        cache: 'no-store',
      })
        .then((response) => {
          if (response.ok && response.status !== 204) window.dispatchEvent(new Event(viewRecorded))
        })
        .catch(() => {})
    }

    record()
    document.addEventListener('visibilitychange', record)
    return () => document.removeEventListener('visibilitychange', record)
  }, [slug])

  return null
}
