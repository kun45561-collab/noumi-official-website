'use client'

import { type ReactNode, useEffect, useRef } from 'react'

const compareScript: string = '/compare-pages/v3.js'

export function CompareContent({
  html,
  isDetail,
  children,
}: {
  html: string
  isDetail: boolean
  children?: ReactNode
}) {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const root = ref.current
    if (!root) return

    void import(/* webpackIgnore: true */ compareScript)
      .then(({ mountCompare }) => {
        if (root.isConnected) mountCompare(root)
      })
      .catch((error: unknown) => console.error('Could not load comparison controls', error))
  }, [])

  const content = {
    __html: html
      .replace(
        /<img\b(?=[^>]*src="\/compare-pages\/assets\/v3-deliverables\/workspace-client\.webp")/,
        '<img loading="eager" fetchpriority="high" decoding="async"',
      )
      .replace(/<img\b(?![^>]*\bloading=)/g, '<img loading="lazy" decoding="async"'),
  }
  if (isDetail) {
    return <main id="main" ref={ref} className="ed-page" dangerouslySetInnerHTML={content} />
  }

  return (
    <main id="main" ref={ref} className="ed-page ed-overview">
      {children}
      <div dangerouslySetInnerHTML={content} />
    </main>
  )
}
