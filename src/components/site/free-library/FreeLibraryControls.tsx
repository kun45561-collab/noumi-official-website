'use client'

import { DownloadDialog, type DownloadStep } from './DownloadDialog'
import type { LibraryPlacement } from '@/lib/site/library-subscription'
import { recoverCover } from '../recover-library-cover'
import Link from 'next/link'
import type { Resource } from '@/lib/site/free-library'
import { assetFor, pathFor } from '@/lib/site/free-library-paths'
import { usePathname, useSearchParams } from 'next/navigation'
import { resourceMatches, resourceScore, resourceTerms } from '@/lib/site/free-library-search'
import { resourcePage } from '@/lib/site/free-library-pagination'
import { fileFormat } from '@/lib/site/free-library-formats'
import { memo, useEffect, useId, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useOfficialAnalytics } from '@/components/site/OfficialAnalyticsProvider'
import { parseOfficialResourceSource } from '@/lib/site/analytics'
import { IconArrow, IconCheck, IconDownload, IconCopy, IconExternal, IconShare } from './icons'

type ResourceEventData = { slug: string; stage: string; format: string }
function eventProps(item: ResourceEventData) {
  const resourceSource =
    typeof window === 'undefined' ? '' : parseOfficialResourceSource(window.location.search)
  return {
    landing_page: typeof window === 'undefined' ? undefined : window.location.pathname,
    resource_id: item.slug,
    ...(resourceSource ? { resource_source: resourceSource } : {}),
    content_cluster: item.stage,
    asset_subtype: item.format,
    page_type: 'free_resource',
  }
}
export function ResourceViewed({ item }: { item: ResourceEventData }): null {
  const { capture } = useOfficialAnalytics()
  const last = useRef('')
  useEffect(() => {
    if (last.current === item.slug) return
    last.current = item.slug
    capture('free_resource_viewed', eventProps(item))
  }, [capture, item])
  return null
}

export function ResourceAction({ item, href, action, placement, className, onAction, children }: {
  item: ResourceEventData
  href: string
  action: 'download' | 'try'
  placement: LibraryPlacement
  className?: string
  onAction?: () => void
  children: ReactNode
}) {
  const { capture } = useOfficialAnalytics()
  const [promptOpen, setPromptOpen] = useState(false)
  const download = action === 'download'
  function track(step?: DownloadStep, outcome?: 'invalid_email') {
    // A single event covers the funnel. Only action=download represents a file request.
    const requestsFile = download && !outcome && (!step || step === 'subscribe' || step === 'only')
    const eventAction = requestsFile ? 'download' : outcome ?? step ?? action
    // Pair the catalog-relative filename with resource_id. Never collect URL parameters.
    const path = href.split(/[?#]/, 1)[0]
    const prefix = assetFor(item.slug + '/')
    const assetId = download && path.startsWith(assetFor(''))
      ? path.slice(path.startsWith(prefix) ? prefix.length : assetFor('').length)
      : undefined
    capture(download ? 'free_resource_download_requested' : 'free_resource_try_clicked', {
      ...eventProps(item),
      action: eventAction,
      ...(outcome ? { outcome } : {}),
      asset_id: assetId,
      cta_id: step ? 'free_resource_download_' + step : 'free_resource_' + action + '_' + placement,
      placement,
      clicked_at: new Date().toISOString(),
      source_path: window.location.pathname,
    })
    if (requestsFile || !download) onAction?.()
  }
  return (
    <>
      <a
        className={className ?? ('fl-btn ' + (download ? 'fl-btn-primary' : 'fl-btn-secondary'))}
        href={href}
        download={download || undefined}
        data-resource-action={action}
        data-resource-placement={placement}
        aria-haspopup={download ? 'dialog' : undefined}
        onClick={(event) => {
          if (
            !download ||
            typeof HTMLDialogElement === 'undefined' ||
            typeof HTMLDialogElement.prototype.showModal !== 'function'
          ) {
            track()
            return
          }
          event.preventDefault()
          setPromptOpen(true)
        }}
      >
        {children}
      </a>
      {promptOpen && (
        <DownloadDialog
          resource={item.slug}
          placement={placement}
          href={href}
          onTrack={track}
          onClose={() => setPromptOpen(false)}
        />
      )}
    </>
  )
}

export type StageLink = { key: string; label: string; href: string; current: boolean }
export type FormatOption = { key: string; label: string; count: number }
export type Section = { key: string; title: string; text: string; href?: string; limit?: number }

const subscribe = () => () => {}
function useHydrated() {
  return useSyncExternalStore(subscribe, () => true, () => false)
}

function ResourcePager({ page, pages, filters }: { page: number; pages: number; filters: string }) {
  const pathname = usePathname()
  const href = (target: number) => {
    const params = new URLSearchParams(filters)
    if (target > 1) params.set('page', String(target))
    return pathname + (params.size ? '?' + params.toString() : '') + '#resource-list'
  }
  const previous = <><IconArrow size={18} /><span>Previous</span></>
  const next = <><span>Next</span><IconArrow size={18} /></>
  return (
    <nav className="fl-pager" aria-label="Resource pages">
      {page > 1 ? (
        <Link className="fl-page-step" href={href(page - 1)} rel="prev" aria-label="Previous page" prefetch={false} scroll={false}>{previous}</Link>
      ) : <span className="fl-page-step" aria-hidden="true">{previous}</span>}
      <div className="fl-page-numbers">
        {Array.from({ length: pages }, (_, i) => i + 1).map((n) => n === page
          ? <span key={n} aria-current="page" aria-label={'Page ' + n}>{n}</span>
          : <Link key={n} href={href(n)} aria-label={'Page ' + n} prefetch={false} scroll={false}>{n}</Link>)}
      </div>
      <span className="fl-page-position">Page {page} of {pages}</span>
      {page < pages ? (
        <Link className="fl-page-step" href={href(page + 1)} rel="next" aria-label="Next page" prefetch={false} scroll={false}>{next}</Link>
      ) : <span className="fl-page-step" aria-hidden="true">{next}</span>}
    </nav>
  )
}

export function FilterResources({ children, all, stages, formats, sections, placeholder, preset = '', typeLinks, intro, allTitle = 'All resources' }: {
  children: { slug: string; stage: string; type: string; section: string; haystack: string; card: CardData; priority: boolean }[]
  all?: { stage: string; type: string; haystack: string }[]
  typeLinks: Record<string, string>
  intro?: ReactNode
  allTitle?: string
  stages: readonly StageLink[]; formats: readonly FormatOption[]; sections: readonly Section[]; placeholder: string; preset?: string
}) {
  const params = useSearchParams()
  const query = params.get('q') || ''
  const type = formats.find((f) => f.key === params.get('type'))?.key || preset
  const ready = useHydrated()
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const field = input.current
    if (field && document.activeElement !== field) field.value = query
    const hash = window.location.hash
    if (hash !== '#resource-list' && hash !== '#browse') return
    // Page one includes the featured sections. Wait until the new grid is in
    // place before aligning it, and leave Back free to restore the exact card.
    const frame = requestAnimationFrame(() => {
      const target = document.querySelector<HTMLElement>(hash)
      if (!target || window.location.hash !== hash) return
      target.focus({ preventScroll: true })
      target.scrollIntoView({ block: 'start', behavior: 'instant' })
      window.history.replaceState(null, '', window.location.pathname + window.location.search)
    })
    return () => cancelAnimationFrame(frame)
  }, [params, query])

  function applyFilters(value: string, format = type) {
    if (input.current && input.current.value !== value) input.current.value = value
    const url = new URL(window.location.href)
    if (value) url.searchParams.set('q', value)
    else url.searchParams.delete('q')
    if (format && format !== preset) url.searchParams.set('type', format)
    else url.searchParams.delete('type')
    url.searchParams.delete('page')
    url.hash = ''
    // Next exposes the new query to useSearchParams without fetching on each keystroke.
    window.history.replaceState(null, '', url)
  }

  const id = useId()
  const terms = resourceTerms(query)
  const matches = (item: { type: string; haystack: string }) =>
    (!type || item.type === type) && resourceMatches(item.haystack, terms)
  const found = children.filter(matches)
  if (terms.length) {
    const scores = new Map(found.map(({ slug, card, type }) => [slug, resourceScore(card.title, slug, terms, type)]))
    found.sort((a, b) => scores.get(b.slug)! - scores.get(a.slug)!)
  }
  // Counts on the stage chips follow the current search and type, across every stage.
  const matchAll = all ? all.filter(matches) : found
  const counts = new Map<string, number>()
  for (const { stage } of matchAll) counts.set(stage, (counts.get(stage) || 0) + 1)
  const filtering = (!!type && type !== preset) || terms.length > 0
  const { page, pages, start, end } = resourcePage(params.get('page'), found.length)
  const filters = new URLSearchParams()
  if (query.trim()) filters.set('q', query.trim())
  if (type && type !== preset) filters.set('type', type)
  const stageFilters = new URLSearchParams(filters)
  if (type) stageFilters.set('type', type)
  const collectionHref = (key: string) =>
    typeLinks[key] + (query.trim() ? '?q=' + encodeURIComponent(query.trim()) : '') + '#browse'
  const stageHref = (s: StageLink) => {
    if (!s.key) return collectionHref(type)
    return s.href + (stageFilters.size ? '?' + stageFilters.toString() : '') + '#browse'
  }
  const grid = (list: typeof children) => <div className="fl-grid">{list.map((item) => <div key={item.slug} className="fl-cell"><Card item={item.card} priority={item.priority} /></div>)}</div>
  return (
    <div className="fl-browse" id="browse" tabIndex={-1}>
      <div className="fl-toolbar">
        <div className="fl-search-row">
        <div className="fl-search-field">
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none"><circle cx="10.8" cy="10.8" r="6.6" stroke="currentColor" strokeWidth="1.7" /><path d="m16 16 4 4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>
          <label className="fl-sr" htmlFor={id}>{placeholder}</label>
          <input id={id} type="search" ref={input} placeholder={placeholder} defaultValue={query} autoComplete="off" disabled={!ready}
            onChange={(e) => applyFilters(e.currentTarget.value)} data-resource-search />
          {query && <button type="button" className="fl-field-clear" aria-label="Clear search" onClick={() => { applyFilters(''); input.current?.focus() }}><svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12"><path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg></button>}
        </div>
          <div className="fl-seg" role="group" aria-label="Filter by type">
            {[{ key: '', label: 'All' }, ...formats].map((f) => !all ? (
              <Link key={f.key} href={collectionHref(f.key)} aria-current={type === f.key ? 'page' : undefined}>{f.label}</Link>
            ) : (
              <button type="button" key={f.key} aria-pressed={type === f.key} disabled={!ready} onClick={() => applyFilters(query, type === f.key ? '' : f.key)}>{f.label}</button>
            ))}
          </div>
        </div>
        <div className="fl-filter-row">
          <nav className="fl-stage-chips" aria-label="Browse by stage">
            {stages.map((s) => (
              <Link key={s.href} href={stageHref(s)} aria-current={s.current ? 'page' : undefined}>
                {s.label}<span className="fl-chip-count">{s.key ? (counts.get(s.key) || 0) : matchAll.length}</span>
              </Link>
            ))}
          </nav>

        </div>
      </div>
      {filtering && (
        <div className="fl-status" role="status" aria-live="polite">
          <span>{found.length} {found.length === 1 ? 'result' : 'results'}{query.trim() ? <> for <strong>{query.trim()}</strong></> : null}</span>
          <button type="button" className="fl-reset" onClick={() => applyFilters('', preset)}>Reset</button>
        </div>
      )}
      <div className="fl-results">
        {found.length === 0 ? (
          <div className="fl-empty">
            <h2>No matching resources found</h2>
            <p>Try a broader search term or choose from the presales topics below.</p>
            <div className="fl-empty-actions">
              {['RFP', 'Security', 'DPA', 'PoC'].map((w) => <button key={w} type="button" onClick={() => applyFilters(w, preset)}>{w}</button>)}
            </div>
          </div>
        ) : !filtering && sections.length > 0 ? (
          <>
            {sections.length > 1 && (
              <nav className="fl-subnav" aria-label="Jump to a task">
                {sections.map((sec) => <a key={sec.key} href={'#' + sec.key.replace('.', '-')}>{sec.title}<span className="fl-chip-count">{found.filter((i) => i.section === sec.key).length}</span></a>)}
              </nav>
            )}
            {sections.map((sec) => {
              const list = found.filter((item) => item.section === sec.key)
              if (!list.length) return null
              return (
                <section className="fl-group" aria-labelledby={id + sec.key} key={sec.key} id={sec.key.replace('.', '-')}>
                  <header className="fl-group-head"><div><h2 id={id + sec.key}>{sec.title}</h2><p>{sec.text}</p></div></header>
                  {grid(list)}
                </section>
              )
            })}
          </>
        ) : (
          <>
            {!filtering && page === 1 && intro}
            <section className="fl-group" id="resource-list" tabIndex={-1} aria-labelledby={id + 'all'}>
              {(!filtering && intro) || pages > 1 ? (
                <header className="fl-group-head fl-list-heading">
                  <h2 id={id + 'all'}>{query.trim() ? 'Search results' : filtering ? formats.find((f) => f.key === type)?.label : allTitle}</h2>
                  {pages > 1 && <span className="fl-range">{start + 1}–{end} of {found.length}</span>}
                </header>
              ) : <h2 id={id + 'all'} className="fl-sr">Results</h2>}
              {grid(found.slice(start, end))}
              {pages > 1 && <ResourcePager page={page} pages={pages} filters={filters.toString()} />}
            </section>
          </>
        )}
      </div>
    </div>
  )
}

/* ---------- detail gallery: the real file, with page thumbnails ---------- */
export function Gallery({ item, pages, alts, sizes, files, labels, chrome }: {
  item: ResourceEventData; pages: string[]; alts: string[]; sizes: [number, number][]; files?: string[]; labels?: string[]
  chrome: { file: string; format: string; orient: string; sheets: string[] | null; activeSheet: string | null }
}) {
  const [index, setIndex] = useState(0)
  const { capture } = useOfficialAnalytics()
  const filename = files?.[index] || chrome.file
  const format = files?.[index]?.split('.').pop()?.toUpperCase() || chrome.format
  const sheet = format === 'XLSX'
  const hasLandscape = sizes.some(([w, h]) => w >= h)
  const hasPortrait = sizes.some(([w, h]) => h > w)
  const mixed = hasLandscape && hasPortrait
  const landscapeLabeled = !mixed && hasLandscape && Boolean(labels?.length)
  const portraitLabeled = !mixed && hasPortrait && Boolean(labels?.length)
  const currentSize = sizes[index]
  const currentPortrait = currentSize ? currentSize[1] > currentSize[0] : chrome.orient === 'portrait'
  const doc = !mixed && !portraitLabeled && chrome.orient === 'portrait'
  return (
    <div className="fl-gallery">
      <div className={'fl-stage-frame' + (mixed ? ' fl-stage-frame-mixed' : landscapeLabeled ? ' fl-stage-frame-landscape' : portraitLabeled ? ' fl-stage-frame-portrait' : '')}>
        <div
          className={
            'fl-window' +
            (sheet ? ' fl-window-sheet' : '') +
            (doc ? ' fl-window-doc' : '') +
            ((mixed && currentPortrait) || portraitLabeled ? ' fl-window-contained' : '') +
            (landscapeLabeled ? ' fl-window-landscape-fit' : '')
          }
        >
          <div className="fl-window-bar">
            <FormatMark format={format} size={16} />
            <span className="fl-window-name">{filename}</span>
            <span className="fl-window-tools">
              {pages.length > 1 && <span className="fl-window-page">{index + 1} / {pages.length}</span>}
              <a href={pages[index]} target="_blank" rel="noopener" onClick={() => capture('official_cta_clicked', { ...eventProps(item), action: 'open_resource_preview' })}>Full size <IconExternal /></a>
            </span>
          </div>
          <div className="fl-window-body" tabIndex={0} aria-label="Document preview">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={pages[index]} alt={alts[index]} width={sizes[index][0]} height={sizes[index][1]} fetchPriority="high" decoding="async" />
          </div>
          {sheet && chrome.sheets && (
            <div className="fl-sheet-tabs" aria-hidden="true">
              {chrome.sheets.map((s) => <span key={s} data-active={s === chrome.activeSheet ? 'true' : undefined}>{s}</span>)}
            </div>
          )}
        </div>
      </div>
      {pages.length > 1 && (
        <div className={'fl-thumbs' + (labels?.length ? ' fl-thumbs-labeled' : '') + (landscapeLabeled ? ' fl-thumbs-wide' : '')} role="tablist" aria-label="Document preview pages">
          {pages.map((p, i) => (
            <button key={p} type="button" role="tab" aria-selected={i === index} aria-label={labels?.[i] || ('Page ' + (i + 1))} onClick={() => setIndex(i)}>
              <span className="fl-thumb-frame">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.replace(/\.webp$/, '-thumb.webp')} alt="" loading="lazy" width={160} height={200} />
              </span>
              {labels?.[i] && <span className="fl-thumb-caption">{labels[i]}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/* Small file-type marks, drawn as plain letterforms rather than vendor logos. */
export function FormatMark({ format, size = 18 }: { format: string; size?: number }) {
  const { glyph, color } = fileFormat(format)
  return (
    <span className="fl-mark" aria-hidden="true" style={{ '--fl-mark': color, '--fl-mark-size': size + 'px' } as CSSProperties}
      data-long={glyph.length > 1 ? 'true' : undefined}>{glyph}</span>
  )
}

function PromptSheet({ item, lines = 9 }: { item: CoverData; lines?: number }) {
  return (
    <div className="fl-prompt-sheet" style={{ '--fl-lines': lines } as CSSProperties}>
      <p className="fl-prompt-text">{item.body}</p>
    </div>
  )
}

type CoverData = Pick<Resource, 'cover' | 'format' | 'coverOrient' | 'coverAlt' | 'body'> & { tint: string }
export type CardData = CoverData & ResourceEventData & {
  title: string
  author: string
  download: string | null
  downloadLabel: string
  shareSource?: 'share_link'
}

export function Cover({ item, priority = false, small = false, animated = false }: {
  item: CoverData; priority?: boolean; small?: boolean; animated?: boolean
}) {
  const source = item.cover && assetFor(item.cover)
  // The scrolling wall repeats each image. Keep both copies on the same
  // responsive candidate as they enter and leave the clipped area.
  const eager = priority || animated
  const sizes = small ? '(max-width: 1024px) 40vw, 195px' : '(max-width: 760px) 84vw, (max-width: 1100px) 40vw, 300px'
  return (
    <div className="fl-cover" style={{ '--tint': item.tint } as CSSProperties} data-format={item.format} data-orient={item.coverOrient}>
      {source ? (
        <div className="fl-cover-sheet">
          {/* Curated from the actual downloadable file or a bundled example. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img ref={recoverCover} onError={(event) => recoverCover(event.currentTarget)} src={source}
            srcSet={source.endsWith('/cover.webp') ? [240, 480, 800, 1200].map((width) =>
              (width === 1200 ? source : source.replace('cover.webp', 'cover-' + width + '.webp')) + ' ' + width + 'w',
            ).join(', ') : undefined}
            sizes={eager ? sizes : 'auto, ' + sizes}
            alt={item.coverAlt} width={1200} height={item.coverOrient === 'portrait' ? 920 : 800}
            loading={eager ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : undefined} decoding="async" />
        </div>
      ) : (
        <PromptSheet item={item} />
      )}
    </div>
  )
}

export function PrimaryAction({ item, compact = false }: { item: CardData; compact?: boolean }) {
  if (!item.download) return <CopyResource item={item} body={item.body} fallback={pathFor(item.slug) + '#fl-prompt'} compact={compact} />
  return (
    <ResourceAction item={item} action="download" placement={compact ? 'card' : 'detail'} href={assetFor(item.download)}>
      {compact ? 'Download' : item.downloadLabel} <IconDownload />
    </ResourceAction>
  )
}

const orgColors: Record<string, string> = { NIST: '#1f4f7a', Noumi: '#2b2357', Anthropic: '#b2593a', Microsoft: '#2f6fb8', OWASP: '#3c3c46', 'Common Paper': '#2e7d5b', 'Cloud Security Alliance': '#2a5d9a', 'State of Maine': '#4a6b3a' }
const publisherTones = ['#5c517f', '#41644c', '#85503b', '#4e637c', '#735071', '#78622e']
const orgColor = (name: string) => orgColors[name] ||
  publisherTones[Array.from(name).reduce((sum, char) => sum + char.charCodeAt(0), 0) % publisherTones.length]

export const Card = memo(function Card({ item, priority = false }: { item: CardData; priority?: boolean }) {
  const href = pathFor(item.slug)
  return (
    <article className="fl-card" data-resource-slug={item.slug} data-scenario={item.stage}>
      <div className="fl-card-media">
        <Link href={href} tabIndex={-1} aria-hidden="true">
          <Cover item={item} priority={priority} />
          <span className="fl-sticker" title={fileFormat(item.format).name}><FormatMark format={item.format} size={18} /></span>
        </Link>
        <span className="fl-sr">{fileFormat(item.format).name}</span>
        <div className="fl-quick" role="group" aria-label={'Get or share ' + item.title}>
          <PrimaryAction item={item} compact />
          <ShareResource item={item} targetPath={href} shareSource={item.shareSource} compact />
        </div>
      </div>
      <h3 className="fl-card-title"><Link href={href}>{item.title}</Link></h3>
      <p className="fl-card-meta"><span className="fl-avatar" aria-hidden="true" style={{ '--org': orgColor(item.author) } as CSSProperties}>{item.author.charAt(0)}</span><span>by <b>{item.author}</b></span></p>
    </article>
  )
})

async function copyText(value: string) {
  try {
    if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(value); return true }
  } catch {}
  const focus = document.activeElement
  const field = document.createElement('textarea')
  field.value = value
  field.setAttribute('readonly', '')
  Object.assign(field.style, { position: 'fixed', opacity: '0', inset: '0 auto auto 0', pointerEvents: 'none' })
  document.body.appendChild(field)
  try { field.select(); return document.execCommand('copy') } catch { return false } finally {
    field.remove()
    if (focus instanceof HTMLElement) focus.focus()
  }
}

function PasteHint({ show }: { show: boolean }) {
  return (
    <span className="fl-paste" data-show={show ? 'true' : 'false'} aria-hidden="true">
      <i>Paste into</i><b>Claude</b><b>ChatGPT</b><b>Gemini</b>
    </span>
  )
}
function useFlash() {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle')
  useEffect(() => {
    if (state !== 'copied') return
    const t = window.setTimeout(() => setState('idle'), 2300)
    return () => window.clearTimeout(t)
  }, [state])
  return [state, setState] as const
}

export function CopyResource({ body, item, fallback, compact = false }: { body: string; item: ResourceEventData; fallback?: string; compact?: boolean }) {
  const [result, setResult] = useFlash()
  const ready = useHydrated()
  const { capture } = useOfficialAnalytics()
  return (
    <>
      <button className="fl-btn fl-btn-primary" type="button" disabled={!ready} data-resource-action="copy" data-copy-state={result}
        onClick={async () => {
          if (await copyText(body)) { setResult('copied'); capture('free_resource_copy_completed', eventProps(item)) } else setResult('failed')
        }}>
        {result === 'copied' ? <IconCheck /> : <IconCopy />}{result === 'copied' ? 'Copied' : compact ? 'Copy' : 'Copy prompt'}
      </button>
      {!compact && <PasteHint show={result === 'copied'} />}
      <span className="fl-sr" role="status">{result === 'copied' ? 'Prompt copied.' : ''}</span>
      {result === 'failed' && <a className="fl-copy-fallback" href={fallback || '#fl-prompt'}>Open the prompt to copy it</a>}
    </>
  )
}

export function ShareResource({
  item,
  targetPath,
  shareSource,
  placement,
  label,
  copiedLabel,
  className,
  compact = false,
  hideIdleIcon = false,
  copiedOverride,
  onCopied,
}: {
  item: ResourceEventData
  targetPath?: string
  shareSource?: 'share_link'
  placement?: 'card' | 'detail' | 'post_download' | 'worked_example'
  label?: string
  copiedLabel?: string
  className?: string
  compact?: boolean
  hideIdleIcon?: boolean
  copiedOverride?: boolean
  onCopied?: () => void
}) {
  const [result, setResult] = useFlash()
  const ready = useHydrated()
  const { capture } = useOfficialAnalytics()
  const resolvedPlacement = placement ?? (compact ? 'card' : 'detail')
  const isCopied = copiedOverride || result === 'copied'
  return (
    <>
      <button
        className={className ?? 'fl-btn fl-btn-secondary'}
        type="button"
        title="Copy a link to share this resource"
        disabled={!ready}
        data-resource-action="share"
        data-resource-placement={resolvedPlacement}
        data-copy-state={isCopied ? 'copied' : result}
        onClick={async () => {
          // Always build from clean pathname so prior query params (e.g. ?src=companion_file) never leak into shared links.
          const shareUrl = new URL(targetPath || window.location.pathname, window.location.origin)
          if (shareSource) shareUrl.searchParams.set('src', shareSource)
          if (await copyText(shareUrl.href)) {
            setResult('copied')
            onCopied?.()
            capture('official_cta_clicked', {
              ...eventProps(item),
              action: 'copy_resource_link',
              cta_id: 'free_resource_share_' + resolvedPlacement,
              placement: resolvedPlacement,
              source_path: window.location.pathname,
            })
          } else {
            setResult('failed')
          }
        }}
      >
        {isCopied ? <IconCheck size={hideIdleIcon ? 14 : undefined} /> : !hideIdleIcon ? <IconShare /> : null}
        {isCopied ? (copiedLabel ?? (compact ? 'Copied' : 'Link copied')) : (label ?? 'Share')}
      </button>
      <span className="fl-sr" role="status">{isCopied ? 'Link copied.' : ''}</span>
    </>
  )
}

export function DetailActions({
  item,
  kind,
  isThirdPartySkill = false,
  companion,
}: {
  item: CardData
  kind?: 'template' | 'prompt' | 'skill' | 'guide'
  isThirdPartySkill?: boolean
  companion?: {
    label: string
    file: string
    format: string
    shareParam?: 'share_link'
    originalLabel?: string
  }
}) {
  const [nudgeOpen, setNudgeOpen] = useState(false)
  const [nudgeLeaving, setNudgeLeaving] = useState(false)
  const [sharedFlash, setSharedFlash] = useFlash()
  useEffect(() => {
    if (!nudgeLeaving) return
    const timer = window.setTimeout(() => {
      setNudgeOpen(false)
      setNudgeLeaving(false)
    }, 240)
    return () => window.clearTimeout(timer)
  }, [nudgeLeaving])
  function openNudge() {
    setNudgeLeaving(false)
    setNudgeOpen(true)
  }
  function closeNudge() {
    if (nudgeLeaving) return
    setNudgeLeaving(true)
  }
  const hasNudge = Boolean((companion && item.download) || (isThirdPartySkill && item.download))
  if (!hasNudge || !item.download) {
    return (
      <div className="fl-actions" role="group" aria-label="Get or share this resource">
        <PrimaryAction item={item} />
        <ShareResource item={item} targetPath={pathFor(item.slug)} shareSource={item.shareSource} placement="detail" />
      </div>
    )
  }
  const companionEvent: ResourceEventData | null = companion
    ? { slug: item.slug, stage: item.stage, format: companion.format }
    : null
  const isCopied = sharedFlash === 'copied'
  const shareParam = companion?.shareParam ?? item.shareSource
  const isChecklist = item.slug.includes('checklist') || item.title.toLowerCase().includes('checklist')
  const nudgeTitle = isThirdPartySkill
    ? 'Share this AI skill'
    : kind === 'guide'
      ? 'Share this guide'
      : isChecklist
        ? 'Share this checklist'
        : 'Share this template'
  return (
    <>
      <div
        className="fl-actions"
        role="group"
        aria-label={companion ? 'Download original template, worked example, or share' : 'Download AI skill or share'}
      >
        <ResourceAction
          item={item}
          action="download"
          placement="detail"
          href={assetFor(item.download)}
          onAction={openNudge}
        >
          {companion?.originalLabel || item.downloadLabel} <IconDownload />
        </ResourceAction>
        {companion && companionEvent && (
          <ResourceAction
            item={companionEvent}
            action="download"
            placement="companion"
            className="fl-btn fl-btn-secondary"
            href={assetFor(companion.file)}
          >
            {companion.label} <IconDownload />
          </ResourceAction>
        )}
        <ShareResource
          item={item}
          targetPath={pathFor(item.slug)}
          shareSource={shareParam}
          placement="detail"
          copiedOverride={isCopied}
          onCopied={() => setSharedFlash('copied')}
        />
      </div>
      {nudgeOpen && typeof document !== 'undefined' && createPortal(
        <section
          aria-label={nudgeTitle}
          className="fl-share-nudge-wrap"
          role="status"
          aria-live="polite"
          data-share-nudge="true"
          data-state={nudgeLeaving ? 'leaving' : 'entering'}
        >
          <div className="fl-share-nudge">
            <div className="fl-share-nudge__copy">
              <h2>
                <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M10 14 14 10"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                  <path
                    d="M11.2 8.2 13 6.4a3.6 3.6 0 1 1 5.1 5.1l-1.8 1.8"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M12.8 15.8 11 17.6a3.6 3.6 0 1 1-5.1-5.1l1.8-1.8"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                {nudgeTitle}
              </h2>
              {companion && companionEvent ? (
                <p>
                  Your {kind === 'guide' ? 'guide' : 'template'} is downloading. Send the link instead of a file so your team gets the
                  filled version too.{' '}
                  <ResourceAction
                    item={companionEvent}
                    action="download"
                    placement="post_download"
                    className="fl-share-nudge__link"
                    href={assetFor(companion.file)}
                  >
                    Download example
                  </ResourceAction>
                </p>
              ) : (
                <p>
                  Your skill pack is downloading. Send the link instead of a ZIP so your team gets
                  SKILL.md and the worked output too.
                </p>
              )}
            </div>
            <div className="fl-share-nudge__actions">
              <button
                type="button"
                className="fl-share-nudge__btn fl-share-nudge__btn--ghost"
                onClick={closeNudge}
              >
                Not now
              </button>
              <ShareResource
                item={item}
                targetPath={pathFor(item.slug)}
                shareSource={shareParam}
                placement="post_download"
                label="Copy link"
                copiedLabel="Link copied"
                className="fl-share-nudge__btn fl-share-nudge__btn--solid"
                hideIdleIcon
                copiedOverride={isCopied}
                onCopied={() => setSharedFlash('copied')}
              />
            </div>
          </div>
        </section>,
        document.body,
      )}
    </>
  )
}

export function CopySkill({ item, href }: { item: ResourceEventData; href: string }) {
  const [body, setBody] = useState('')
  const [copied, setCopied] = useState(false)
  const [failed, setFailed] = useState(false)
  const { capture } = useOfficialAnalytics()
  useEffect(() => {
    const controller = new AbortController()
    fetch(href, { signal: controller.signal }).then(async (response) => {
      if (!response.ok) throw new Error('Skill file unavailable')
      setBody(await response.text())
    }).catch(() => {})
    return () => controller.abort()
  }, [href])
  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(false), 2300)
    return () => window.clearTimeout(timer)
  }, [copied])
  return (
    <>
      <button className="fl-btn fl-btn-secondary" type="button" data-resource-action="skill-copy" data-copy-state={copied ? 'copied' : 'idle'}
        disabled={!body} onClick={async () => {
          const success = await copyText(body)
          setCopied(success); setFailed(!success)
          if (success) capture('free_resource_copy_completed', { ...eventProps(item), asset_subtype: 'SKILL.md' })
        }}>
        {copied ? <IconCheck /> : <IconCopy />}{copied ? 'SKILL.md copied' : 'Copy SKILL.md'}
      </button>
      <PasteHint show={copied} />
      <span role="status" className="fl-sr">{copied ? 'Skill instructions copied.' : ''}</span>
      {failed && <a className="fl-copy-fallback" href={href}>Open SKILL.md to copy it</a>}
    </>
  )
}
