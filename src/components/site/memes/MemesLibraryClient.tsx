'use client'

import { useCallback, useLayoutEffect, useMemo, useRef, type CSSProperties } from 'react'
import { useOfficialAnalytics } from '@/components/site/OfficialAnalyticsProvider'
import { useRouter } from 'next/navigation'
import {
  MEMES_COLLECTION_NAME,
  MEME_CATEGORIES,
  memeCategoryPath,
  type MemeRoleKey,
} from '@/lib/site/meme-categories'
import { withMemeAssets, type MemeEntry, type MemeRecord } from '@/lib/site/meme-assets'
import { mountGallery } from './gallery.mjs'
import { icon } from './icons.mjs'
import { makeRows } from './layout.mjs'
import { MemeViewer } from './MemeViewer'

type Props = {
  entries: MemeRecord[]
  role: MemeRoleKey
  total: number
  initialSlug?: string
  initialQuery?: string
  collectionTitle: string
  collectionDescription: string
}

export function MemesLibraryClient({
  entries: records,
  role,
  total,
  initialSlug,
  initialQuery = '',
  collectionTitle,
  collectionDescription,
}: Props) {
  const entries = useMemo(() => records.map(withMemeAssets), [records])
  const root = useRef<HTMLDivElement>(null)
  const router = useRouter()
  // A change in SDK readiness must not remount the gallery or replay deep links.
  const { capture } = useOfficialAnalytics()
  const captureRef = useRef(capture)
  useLayoutEffect(() => {
    captureRef.current = capture
  }, [capture])
  const count = entries.length
  const countLabel = `${count} ${count === 1 ? 'meme' : 'memes'}`
  const rows: { items: MemeEntry[] }[] = useMemo(() => makeRows(entries, 1224, 16), [entries])

  const navigateCategory = useCallback(
    (nextRole: MemeRoleKey, query: string) => {
      const category = MEME_CATEGORIES.find(({ key }) => key === nextRole)
      if (!category) return

      const url = new URL(window.location.href)
      url.pathname = memeCategoryPath(category)
      url.searchParams.delete('meme')
      if (query.trim()) url.searchParams.set('q', query.trim())
      else url.searchParams.delete('q')
      router.push(url.pathname + url.search, { scroll: false })
    },
    [router],
  )

  useLayoutEffect(() => {
    const host = root.current
    if (!host) return

    // Keep React's server-rendered nodes intact while the gallery moves its own rows and viewer.
    const rendered = Array.from(host.childNodes)
    host.replaceChildren(...rendered.map((node) => node.cloneNode(true)))
    const unmount = mountGallery(host, entries, initialSlug ?? null, {
      role,
      query: initialQuery,
      collectionName: MEMES_COLLECTION_NAME,
      collectionTitle,
      collectionDescription,
      navigateCategory,
      capture: (...args: Parameters<typeof capture>) => captureRef.current(...args),
    })

    return () => {
      unmount()
      host.replaceChildren(...rendered)
    }
  }, [
    entries,
    role,
    initialSlug,
    initialQuery,
    collectionTitle,
    collectionDescription,
    navigateCategory,
  ])

  return (
    <div ref={root} style={{ display: 'contents' }}>
      <section className="mm-tools" aria-label="Filter memes">
        <nav className="mm-roles" aria-label="Meme categories">
          {MEME_CATEGORIES.map((category) => (
            <a
              key={category.key}
              href={memeCategoryPath(category)}
              data-role={category.key}
              aria-current={category.key === role ? 'page' : undefined}
            >
              {category.key === 'all' ? `All ${total}` : category.label}
            </a>
          ))}
        </nav>
        <div className="mm-select">
          <select aria-label="Filter by role" defaultValue={role}>
            {MEME_CATEGORIES.map(({ key, shortLabel }) => (
              <option key={key} value={key}>
                {key === 'all' ? `All ${total}` : shortLabel}
              </option>
            ))}
          </select>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            width="16"
            height="16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </div>
        <div className="mm-search">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            width="19"
            height="19"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="10.5" cy="10.5" r="7.2" />
            <path d="m16 16 5.3 5.3" />
          </svg>
          <input
            type="search"
            placeholder="Search"
            aria-label="Search memes"
            autoComplete="off"
            defaultValue={initialQuery}
            maxLength={160}
          />
          <button
            type="button"
            className="mm-clear"
            aria-label="Clear search"
            hidden
            dangerouslySetInnerHTML={{ __html: icon('close', 18) }}
          />
        </div>
        <button
          type="button"
          className="mm-random"
          aria-label="Shuffle memes"
          title="Shuffle memes"
          disabled={count < 2}
          dangerouslySetInnerHTML={{ __html: icon('dice', 26) }}
        />
      </section>

      <section aria-label="Meme gallery">
        <span className="mm-sr mm-list-status" role="status" aria-atomic="true">
          {countLabel}
        </span>
        <div className="mm-gallery">
          {rows.map(({ items }) => (
            <div
              key={items[0].slug}
              className={items.length === 1 ? 'mm-row mm-row-single' : 'mm-row'}
            >
              {items.map((item) => (
                <MemeCard
                  key={item.slug}
                  item={item}
                  sizes={items === rows[0].items ? firstRowSizes(entries, item) : undefined}
                />
              ))}
            </div>
          ))}
        </div>
        <div className="mm-empty" hidden={count !== 0}>
          <p>No memes found. That’s a first.</p>
          <button type="button" data-reset="">
            Show all {countLabel}
          </button>
        </div>
      </section>

      <MemeViewer />
      <noscript>
        <style>
          {
            '.mm-select,.mm-search,.mm-random,.mm-thumb:not([src]),.mm-empty button{display:none}.mm-tools{position:static}.mm-tools .mm-roles{display:flex;flex-wrap:wrap}'
          }
        </style>
      </noscript>
    </div>
  )
}

// Start the first desktop row while parsing HTML, without waiting for hydration.
// Mirror the gallery's proportional columns for the browser preload scanner.
function firstRowSizes(entries: MemeEntry[], item: MemeEntry) {
  if (entries.length < 2) return '92vw'
  const first = entries.slice(0, 3).map((e) => e.width / e.height)
  const ratio = item.width / item.height
  const total = first.reduce((a, b) => a + b)
  const pair =
    item === entries[2] && entries[3]
      ? ratio / (ratio + entries[3].width / entries[3].height)
      : ratio / (first[0] + first[1])
  const trio = ratio / total
  const minTriple = Math.max(933, 32 + (244 * total) / Math.min(...first))
  const wide =
    minTriple <= 1224 && entries.length >= 3
      ? `(min-width: ${Math.ceil(minTriple / 0.92)}px) calc((min(92vw, 1224px) - 32px) * ${trio}), `
      : ''
  return wide + `(min-width: 711px) calc((min(92vw, 1224px) - 16px) * ${pair}), 92vw`
}

function MemeCard({ item, sizes }: { item: MemeEntry; sizes?: string }) {
  const { slug, title, alt, width, height, src, downloadSrc, variants } = item
  const srcSet = variants.map(({ url, width: size }) => `${url} ${size}w`).join(', ')
  const dimensions = { width, height, decoding: 'async' as const }

  return (
    <a
      className="mm-print"
      data-slug={slug}
      href={downloadSrc}
      aria-label={`Open meme: ${title}`}
      style={{ '--ratio': width / height } as CSSProperties}
    >
      {/* Keep the full non-script gallery, but do not ask the browser to
          fetch several screens of lazy images before the first paint. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className="mm-thumb"
        alt={alt}
        {...dimensions}
        {...(sizes ? { src, srcSet, sizes, fetchPriority: 'high' as const } : {})}
      />
      {!sizes && (
        <noscript>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            alt={alt}
            {...dimensions}
            src={src}
            srcSet={srcSet}
            sizes="(min-width: 1014px) 28vw, (min-width: 710px) 44vw, 92vw"
            loading="lazy"
          />
        </noscript>
      )}
    </a>
  )
}
