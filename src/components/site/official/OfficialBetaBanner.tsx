'use client'

import Link from 'next/link'

/** 官网顶部公告横幅。 */
export function OfficialBetaBanner() {
  return (
    <aside aria-label="Free presales resource library" className="official-beta-banner">
      <div className="official-beta-banner__inner">
        <p className="official-beta-banner__title">
          Free Presales Library: 165 RFP Templates, Matrices &amp; AI Skills —{' '}
          <Link className="official-beta-banner__link" href="/resources" prefetch={false}>
            Explore the library
          </Link>
        </p>
        <span aria-hidden="true" className="official-beta-banner__arrow">
          →
        </span>
      </div>
    </aside>
  )
}
