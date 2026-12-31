'use client'

import { DownloadDialog, type DownloadStep } from './DownloadDialog'
import type { LibraryPlacement } from '@/lib/site/library-subscription'
import { recoverCover } from '../recover-library-cover'
import Link from 'next/link'
import type { Resource } from '@/lib/site/free-library'
import { previousSlug } from '@/lib/site/free-library-slugs'
import { assetFor, pathFor } from '@/lib/site/free-library-paths'
import { usePathname, useSearchParams } from 'next/navigation'
import {
  listingGraph,
  type ListingContext,
  type ListingPage,
  selectCards,
  type BrowseFlags,
  type BrowseRow,
  type BrowseView,
} from '@/lib/site/free-library-browse'
import { needsAnotherTool, prepareTerms } from '@/lib/site/free-library-search'
import { fileFormat } from '@/lib/site/free-library-formats'
import {
  createContext,
  useContext,
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { useOfficialAnalytics } from '@/components/site/OfficialAnalyticsProvider'
import { parseOfficialResourceSource } from '@/lib/site/analytics'
import {
  IconArrow,
  IconCheck,
  IconChevron,
  IconDownload,
  IconCopy,
  IconExternal,
  IconShare,
} from './icons'

export type ResourceEventData = { slug: string; stage: string; format: string }
export function eventProps(item: ResourceEventData) {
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

type DownloadNotice = {
  trigger?: HTMLAnchorElement
  item: ResourceEventData
  title?: string
  kind?: Resource['kind']
  example?: { file: string; format: string }
  shareSource?: 'share_link'
}
const DownloadContext = createContext<((notice: DownloadNotice) => void) | null>(null)

// Preserve the package's names. Qualify loose examples in the Downloads folder.
function savedExample(slug: string, file: string) {
  const match = file.match(/(?:^|\/)(example(?:-\d+)?(?:\.[a-z0-9]+)+)$/)
  return match ? slug + '-' + match[1] : undefined
}

export function ResourceAction({
  item,
  href,
  action,
  placement,
  className,
  onAction,
  notice,
  label,
  saveAs,
  children,
}: {
  item: ResourceEventData
  href: string
  action: 'download' | 'try'
  placement: LibraryPlacement
  className?: string
  onAction?: () => void
  notice?: Omit<DownloadNotice, 'item'>
  label?: string
  saveAs?: string
  children: ReactNode
}) {
  const { capture } = useOfficialAnalytics()
  const [promptOpen, setPromptOpen] = useState(false)
  const download = action === 'download'
  const showNotice = useContext(DownloadContext)
  const filename = placement === 'file' ? saveAs : savedExample(item.slug, href)
  const trigger = useRef<HTMLAnchorElement>(null)
  const requested = useRef(false)
  function notifyDownload() {
    if (placement !== 'post_download')
      showNotice?.({ item, ...notice, trigger: trigger.current ?? undefined })
  }
  function track(step?: DownloadStep, outcome?: 'invalid_email') {
    // A single event covers the funnel. Only action=download represents a file request.
    const requestsFile = download && !outcome && (!step || step === 'subscribe' || step === 'only')
    const eventAction = requestsFile ? 'download' : (outcome ?? step ?? action)
    // Pair the catalog-relative filename with resource_id. Never collect URL parameters.
    const path = href.split(/[?#]/, 1)[0]
    const prefix = assetFor(item.slug + '/')
    const assetId =
      download && path.startsWith(assetFor(''))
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
    if (requestsFile) {
      // Let the subscription confirmation finish before revealing the share prompt.
      if (step) requested.current = true
      else notifyDownload()
    }
    if (requestsFile || !download) onAction?.()
  }
  return (
    <>
      <a
        className={className ?? 'fl-btn ' + (download ? 'fl-btn-primary' : 'fl-btn-secondary')}
        href={href}
        ref={trigger}
        download={download ? (filename ?? true) : undefined}
        aria-label={label}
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
          saveAs={filename}
          onTrack={track}
          onClose={() => {
            setPromptOpen(false)
            if (requested.current) notifyDownload()
            requested.current = false
          }}
        />
      )}
    </>
  )
}

export type StageLink = { key: string; label: string; href: string; current: boolean }
export type FormatOption = { key: string; label: string; count: number }
export type Section = { key: string; title: string; text: string; href?: string; limit?: number }

// The server renders real GET links. A reader can type and use one of them
// before React has attached. Preserve that edit on both sides of navigation.
// This script is static. Only URLSearchParams handles the user's text.
const keepEarlySearch = `(function () {
  const bar = document.currentScript.parentElement
  // Start while the scripts are in flight, without delaying HTML parsing.
  // Never put a visitor's query in the shared request or its referrer.
  const version = document.currentScript.dataset.index
  const net = navigator.connection
  if (version && !document.hidden && navigator.onLine !== false && typeof fetch === 'function'
      && !(net && (net.saveData || /[23]g$/.test(net.effectiveType)))) {
    const controller = new AbortController()
    const cancel = () => {
      if (bar.earlyCatalogue?.result === result) delete bar.earlyCatalogue
      controller.abort()
    }
    const timer = setTimeout(cancel, 30000)
    window.addEventListener('offline', cancel, {once:true})
    const result = fetch('/resources/search-index?v=' + version, {
      signal: controller.signal, referrerPolicy: 'no-referrer'
    }).then(r => r.status === 404 ? false : r.ok ? r.json() : null).catch(() => null).finally(() => {
      clearTimeout(timer)
      window.removeEventListener('offline', cancel)
    })
    bar.earlyCatalogue = {version, result}
  }
  // A click before hydration, or a server fallback, opens a new document.
  // Only that tab's next filter navigation can consume this position.
  const key = 'noumi:library-filter'
  // A cancelled GET can leave a position behind. Public #browse links
  // always honour the anchor, even when opened straight after cancellation.
  if (location.hash === '#fl-filter' || location.hash === '#browse') try {
    const saved = JSON.parse(sessionStorage.getItem(key))
    sessionStorage.removeItem(key)
    const params = new URLSearchParams(location.search)
    if (location.hash === '#fl-filter' && saved && saved.path === location.pathname &&
        saved.format === params.get('type') && saved.page === params.get('page') && saved.width === innerWidth &&
        Math.abs(Date.now() - saved.at) < 30000 && Number.isFinite(saved.top) &&
        Math.abs(saved.top) < innerHeight + 500 &&
        performance.getEntriesByType('navigation')[0]?.type === 'navigate') {
      history.replaceState(history.state, '', location.pathname + location.search)
      const cancel = new AbortController()
      const stop = () => cancel.abort()
      for (const name of ['pointerdown','keydown','wheel','touchstart','pagehide','popstate'])
        window.addEventListener(name, stop, {passive:true,signal:cancel.signal})
      function align() {
        if (cancel.signal.aborted || !bar.isConnected || innerWidth !== saved.width) return
        const toolbar = bar.querySelector('.fl-toolbar')
        if (!toolbar) return
        const strip = toolbar.querySelector(saved.stage ? '.fl-stage-chips' : '.fl-seg')
        if (strip) {
          strip.scrollLeft = saved.left
          if (saved.keyboard) strip.querySelector('[aria-current="page"]')?.focus({preventScroll:true})
        }
        const hero = bar.closest('main')?.querySelector('.fl-hero')
        if (hero && toolbar.getBoundingClientRect().top + scrollY < saved.top - 1) {
          hero.style.minBlockSize = saved.top + 'px'
          const reset = () => {
            window.removeEventListener('resize', resize)
            hero.style.removeProperty('min-block-size')
          }
          const resize = () => { if (innerWidth !== saved.width) reset() }
          window.addEventListener('resize', resize)
          bar.releaseHeight = reset
        }
        const dy = toolbar.getBoundingClientRect().top - saved.top
        if (Math.abs(dy) > 1) window.scrollBy({top:dy,behavior:'instant'})
      }
      requestAnimationFrame(align)
      const finish = () => {
        align()
        document.fonts.ready.then(() => { align(); stop() })
      }
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', finish, {once:true})
      } else requestAnimationFrame(finish)
    }
  } catch {}
  function follow(event) {
    const link = event.target.closest('.fl-pager a, .fl-stage-chips a, .fl-seg a')
    const input = bar.querySelector('input[data-resource-search]')
    if (!link || !input || event.defaultPrevented) return
    const next = new URL(link.href)
    const query = input.value.trim()
    if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && !event.button &&
        next.origin === location.origin && link.closest('.fl-toolbar')) {
      if (query === (next.searchParams.get('q') || '') &&
          next.pathname + next.search === location.pathname + location.search) {
        event.preventDefault()
        return
      }
      try {
        sessionStorage.setItem(key, JSON.stringify({
          format:next.searchParams.get('type'), page:next.searchParams.get('page'),
          path:next.pathname, at:Date.now(), width:innerWidth, top:bar.querySelector('.fl-toolbar').getBoundingClientRect().top,
          left:link.parentElement.scrollLeft, stage:!!link.closest('.fl-stage-chips'), keyboard:event.detail === 0
        }))
        next.hash = 'fl-filter'
        if (input.value === input.defaultValue || (next.searchParams.get('q') || '') === query) {
          event.preventDefault()
          location.assign(next)
          return
        }
      } catch {}
    }
    if (input.value === input.defaultValue) return
    if (next.origin !== location.origin || (next.searchParams.get('q') || '') === query) return
    function apply(url) {
      if (query) url.searchParams.set('q', query)
      else url.searchParams.delete('q')
    }
    apply(next)
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button) {
      link.href = next.href
      return
    }
    event.preventDefault()
    const current = new URL(location.href)
    apply(current)
    current.searchParams.delete('page')
    current.hash = ''
    // When selecting the current filter with a new draft, rewriting the URL
    // first would turn the subsequent GET into a same-document anchor jump.
    if (next.pathname + next.search !== current.pathname + current.search) {
      history.replaceState(history.state, '', current)
    }
    location.assign(next)
  }
  bar.addEventListener('click', follow, true)
  bar.addEventListener('auxclick', follow, true)
  bar.addEventListener('fl-ready', function () {
    bar.removeEventListener('click', follow, true)
    bar.removeEventListener('auxclick', follow, true)
  }, {once:true})
})()`

const subscribe = () => () => {}
export function useHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  )
}

// A deliberate hover or keyboard pause can warm a single route. Leave scrolling,
// data saver, touch and typed searches alone. File and share actions use plain links.
function BrowseLink({
  href,
  ...props
}: Omit<React.ComponentProps<typeof Link>, 'href' | 'prefetch'> & { href: string }) {
  const [intent, setIntent] = useState('')
  function prepare(link: HTMLAnchorElement) {
    if (intent === href || constrainedConnection() || props['aria-current'] === 'page') return
    const target = new URL(link.href)
    if (
      target.origin !== location.origin ||
      target.searchParams.has('q') ||
      new URL(location.href).searchParams.has('q')
    )
      return
    window.setTimeout(() => {
      if (
        link.isConnected &&
        link.href === target.href &&
        link.matches(':hover, :focus-visible') &&
        !document.hidden &&
        !constrainedConnection() &&
        !new URL(location.href).searchParams.has('q')
      ) {
        setIntent(href)
      }
    }, 105)
  }
  return (
    <Link
      {...props}
      href={href}
      prefetch={intent === href}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse' || event.pointerType === 'pen')
          prepare(event.currentTarget)
      }}
      onPointerLeave={() => setIntent('')}
      onFocus={(event) => {
        if (event.currentTarget.matches(':focus-visible')) prepare(event.currentTarget)
      }}
      onBlur={() => setIntent('')}
    />
  )
}

function ResourcePager({ page, pages, filters }: { page: number; pages: number; filters: string }) {
  const pathname = usePathname()
  const href = (target: number) => {
    const params = new URLSearchParams(filters)
    if (target > 1) params.set('page', String(target))
    return pathname + (params.size ? '?' + params.toString() : '') + '#resource-list'
  }
  const previous = (
    <>
      <IconArrow size={18} />
      <span>Previous</span>
    </>
  )
  const next = (
    <>
      <span>Next</span>
      <IconArrow size={18} />
    </>
  )
  return (
    <nav className="fl-pager" aria-label="Resource pages">
      {page > 1 ? (
        <BrowseLink
          className="fl-page-step"
          href={href(page - 1)}
          rel="prev"
          aria-label="Previous page"
          scroll={false}
        >
          {previous}
        </BrowseLink>
      ) : (
        <span className="fl-page-step" aria-hidden="true">
          {previous}
        </span>
      )}
      <div className="fl-page-numbers">
        {Array.from({ length: pages }, (_, i) => i + 1).map((n) =>
          n === page ? (
            <span key={n} aria-current="page" aria-label={'Page ' + n}>
              {n}
            </span>
          ) : (
            <BrowseLink key={n} href={href(n)} aria-label={'Page ' + n} scroll={false}>
              {n}
            </BrowseLink>
          ),
        )}
      </div>
      <span className="fl-page-position">
        Page {page} of {pages}
      </span>
      {page < pages ? (
        <BrowseLink
          className="fl-page-step"
          href={href(page + 1)}
          rel="next"
          aria-label="Next page"
          scroll={false}
        >
          {next}
        </BrowseLink>
      ) : (
        <span className="fl-page-step" aria-hidden="true">
          {next}
        </span>
      )}
    </nav>
  )
}

export function CollectionHeading({
  title,
  description,
  pageTitle,
  pageDescription,
}: {
  title: string
  description: string
  pageTitle?: string
  pageDescription?: string
}) {
  const paged = useSearchParams().has('page')
  return (
    <>
      <h1>{paged && pageTitle ? pageTitle : title}</h1>
      <p className="fl-lead">{paged && pageDescription ? pageDescription : description}</p>
    </>
  )
}

function constrainedConnection() {
  const { connection } = navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string }
  }
  return (
    navigator.onLine === false ||
    connection?.saveData ||
    /[23]g$/.test(connection?.effectiveType ?? '')
  )
}

// Each page is complete without JavaScript. Share one index between client-side
// filters and searches instead of hydrating the entire catalogue with every page.
let request: { version: string; rows: Promise<BrowseRow[]> } | undefined

type EarlyIndex = { version: string; result: Promise<BrowseRow[] | null | false> }
class StaleIndex extends Error {}

async function fetchRows(version: string) {
  const root = document.getElementById('browse') as
    | (HTMLElement & { earlyCatalogue?: EarlyIndex })
    | null
  const early = root?.earlyCatalogue
  if (root) delete root.earlyCatalogue
  if (early?.version === version) {
    const initial = await early.result
    if (initial === false) throw new StaleIndex()
    if (Array.isArray(initial) && initial.length) return initial
    throw new Error('Catalogue unavailable')
  }
  const controller = new AbortController()
  const cancel = () => controller.abort()
  window.addEventListener('offline', cancel)
  const timer = window.setTimeout(cancel, 30000)
  try {
    if (navigator.onLine === false) throw new Error('Offline')
    const response = await fetch('/resources/search-index?v=' + version, {
      referrerPolicy: 'no-referrer',
      signal: controller.signal,
    })
    if (response.status === 404) throw new StaleIndex()
    if (!response.ok) throw new Error('Catalogue unavailable')
    const items: BrowseRow[] = await response.json()
    if (!Array.isArray(items) || !items.length) throw new StaleIndex()
    return items
  } finally {
    window.clearTimeout(timer)
    window.removeEventListener('offline', cancel)
  }
}

function loadRows(version: string) {
  if (request?.version !== version) {
    const rows: Promise<BrowseRow[]> = fetchRows(version).catch((error) => {
      if (request?.rows === rows) request = undefined
      throw error
    })
    request = { version, rows }
  }
  return request.rows
}

// Do not block first paint or reserve time for the index while the user
// is scrolling. Direct input still works before the first idle opportunity.
function prepareSearch(rows: BrowseRow[]) {
  if (typeof window.requestIdleCallback !== 'function') return
  let index = 0
  let idle = 0
  function prepare(deadline: IdleDeadline) {
    const begin = performance.now()
    while (index < rows.length && deadline.timeRemaining() > 1 && performance.now() - begin < 3) {
      index = prepareTerms(rows, index, 8)
    }
    if (index < rows.length) idle = window.requestIdleCallback(prepare)
  }
  idle = window.requestIdleCallback(prepare)
  return () => window.cancelIdleCallback(idle)
}

function useResults(
  initial: BrowseView,
  version: string,
  flags: BrowseFlags,
  preset: string,
  stage: string,
) {
  const [loaded, setLoaded] = useState<{ version: string; rows: BrowseRow[] } | null>(null)
  const rows = loaded?.version === version ? loaded.rows : undefined
  const original =
    initial.query === flags.query &&
    initial.type === flags.type &&
    initial.rawPage === flags.rawPage
  const pending = !original && !rows
  const { type, query, rawPage } = flags

  useEffect(() => {
    if (rows && !constrainedConnection()) return prepareSearch(rows)
  }, [rows])

  // Start before the first keystroke. On a metered connection, wait for
  // focus or actual input. A failed speculative request never navigates.
  useEffect(() => {
    if (constrainedConnection() || document.hidden) return
    let current = true
    function warm() {
      if (document.hidden || constrainedConnection()) return
      void loadRows(version)
        .then((rows) => {
          if (current) setLoaded({ version, rows })
        })
        .catch(() => {})
    }
    // On a stage page, give the visible cards and the first navigation
    // priority over the full-library index. Focus, typing or filtering
    // can still start the same request immediately.
    const defer = stage && !document.activeElement?.matches('[data-resource-search]')
    const timer = defer ? window.setTimeout(warm, 1200) : undefined
    if (!defer) warm()
    return () => {
      current = false
      window.clearTimeout(timer)
    }
  }, [version, stage])

  const [interrupted, setInterrupted] = useState(false)
  const [attempt, retry] = useState(0)
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    if (!pending) return
    let current = true
    // The request is independent of the text. Keep the last rendered cards
    // and the current input across a disconnect, even as the user types.
    let timer: number
    const offline = () => {
      window.clearTimeout(timer)
      if (current) setInterrupted(true)
    }
    const online = () => {
      if (!current) return
      setInterrupted(false)
      setSlow(false)
      window.clearTimeout(timer)
      timer = window.setTimeout(() => setSlow(true), 4000)
      loadRows(version).then(
        (rows) => {
          if (current) {
            window.clearTimeout(timer)
            setInterrupted(false)
            setSlow(false)
            setLoaded({ version, rows })
          }
        },
        (error) => {
          if (!current) return
          if (error instanceof StaleIndex && navigator.onLine !== false) {
            // Only an obsolete catalogue requires the server's current GET.
            window.history.replaceState(window.history.state, '', '#browse')
            window.location.reload()
          } else offline()
        },
      )
    }
    window.addEventListener('offline', offline)
    window.addEventListener('online', online)
    if (navigator.onLine === false) offline()
    else online()
    return () => {
      current = false
      window.clearTimeout(timer)
      window.removeEventListener('offline', offline)
      window.removeEventListener('online', online)
    }
  }, [version, pending, attempt])

  const view = useMemo(
    () =>
      original || !rows ? initial : selectCards(rows, { query, type, rawPage }, preset, stage),
    [original, initial, rows, query, type, rawPage, preset, stage],
  )
  return {
    view,
    interrupted: pending && interrupted,
    slow: pending && slow,
    tryAgain: () => retry((n) => n + 1),
  }
}

// Keep every destination available as a normal link, including without JS.
function BrowseMenu({
  group,
  className,
  label,
  children,
}: {
  group: string
  className: string
  label: ReactNode
  children: ReactNode
}) {
  const menu = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    const node = menu.current
    if (!node) return
    const nav = node.querySelector('nav')
    if (!nav) return
    // Keep the browser's scrollbar when it takes up space. With overlay
    // scrollbars, draw a persistent position cue in the existing gutter.
    const updatePosition = () => {
      if (!node.open) return
      const height = nav.clientHeight
      const overflow = nav.scrollHeight - height
      const track = height - 26
      if (overflow <= 0 || track <= 0 || nav.offsetWidth > nav.clientWidth) {
        node.style.removeProperty('--fl-thumb-height')
        node.style.removeProperty('--fl-thumb-offset')
        return
      }
      const thumb = Math.max(16, Math.round((track * height) / nav.scrollHeight))
      const progress = Math.min(1, Math.max(0, nav.scrollTop / overflow))
      node.style.setProperty('--fl-thumb-height', thumb + 'px')
      node.style.setProperty(
        '--fl-thumb-offset',
        13 + Math.round((track - thumb) * progress) + 'px',
      )
    }
    const resize =
      typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(updatePosition)
    resize?.observe(nav)
    node.addEventListener('toggle', updatePosition)
    nav.addEventListener('scroll', updatePosition, { passive: true })
    updatePosition()
    function dismiss(event: Event) {
      if (node?.open && event.target instanceof Node && !node.contains(event.target))
        node.open = false
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('focusin', dismiss)
    return () => {
      resize?.disconnect()
      node.removeEventListener('toggle', updatePosition)
      nav.removeEventListener('scroll', updatePosition)
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('focusin', dismiss)
    }
  }, [])
  return (
    <details
      ref={menu}
      name={group}
      className={'fl-chooser ' + className}
      onToggle={(event) => {
        const node = event.currentTarget
        if (!node.open) return
        const nav = node.querySelector('nav')
        if (!nav) return
        nav.scrollTop = 0
        const selected = nav.querySelector<HTMLElement>('[aria-current="page"]')
        if (selected && selected.offsetTop + selected.offsetHeight > nav.clientHeight - 8) {
          nav.scrollTop = selected.offsetTop + selected.offsetHeight + 8 - nav.clientHeight
        }
        if (nav.getBoundingClientRect().bottom > window.innerHeight - 16) {
          node.scrollIntoView({ block: 'start', behavior: 'instant' })
        }
      }}
      onKeyDown={(event) => {
        const node = event.currentTarget
        if (!node.open) return
        if (event.key === 'Escape') {
          event.preventDefault()
          node.open = false
          node.querySelector('summary')?.focus({ preventScroll: true })
        }
      }}
      onClick={(event) => {
        if (
          event.target instanceof Element &&
          event.target.closest('a') &&
          !event.ctrlKey &&
          !event.metaKey &&
          !event.altKey &&
          !event.shiftKey
        ) {
          event.currentTarget.open = false
        }
      }}
    >
      <summary>
        {label}
        <IconChevron size={16} aria-hidden="true" />
      </summary>
      {children}
    </details>
  )
}

// History edits do not go through Next's server metadata pass. Update the
// existing head elements in place, without a network request for each query.
// Restore only values this view still owns when the router changes pages.
function syncListingHead(page: ListingPage, robots: string) {
  const undo: (() => void)[] = []
  const set = (selector: string, attr: string, value: string) => {
    for (const el of document.head.querySelectorAll(selector)) {
      const saved = el.getAttribute(attr)
      if (saved === value || saved === null) continue
      el.setAttribute(attr, value)
      undo.push(() => {
        if (el.getAttribute(attr) === value) el.setAttribute(attr, saved)
      })
    }
  }
  const title = document.head.querySelector('title')
  if (title && title.textContent !== page.title) {
    const previous = title.textContent
    title.textContent = page.title
    undo.push(() => {
      if (title.textContent === page.title) title.textContent = previous
    })
  }
  set('meta[name="robots"]', 'content', robots)
  set('link[rel="canonical"],link[rel="alternate"][hreflang="x-default"]', 'href', page.canonical)
  set('meta[property="og:url"]', 'content', page.canonical)
  set('meta[property="og:title"],meta[name="twitter:title"]', 'content', page.title)
  set(
    'meta[name="description"],meta[property="og:description"],meta[name="twitter:description"]',
    'content',
    page.description,
  )
  return () => {
    for (const restore of undo) restore()
  }
}

function useListingHead(page: ListingPage, robots: string) {
  const settled = useRef(false)
  useLayoutEffect(() => {
    if (settled.current) return syncListingHead(page, robots)

    // A draft entered before hydration may already have changed the results.
    // Let React claim the original server links before changing their hrefs,
    // or it can insert a second canonical for the previous page.
    let restore: (() => void) | undefined
    let idle: number | undefined
    const sync = () => {
      settled.current = true
      restore = syncListingHead(page, robots)
    }
    let frame = requestAnimationFrame(() => {
      if (typeof window.requestIdleCallback === 'function') {
        idle = window.requestIdleCallback(sync, { timeout: 250 })
      } else {
        frame = requestAnimationFrame(sync)
      }
    })
    return () => {
      cancelAnimationFrame(frame)
      if (idle !== undefined) window.cancelIdleCallback(idle)
      restore?.()
    }
  }, [page, robots])
}

// Native history restoration can run before the catalog's web fonts settle.
// Keep the selected card's viewport offset in this history entry only.
function rememberCard(event: React.MouseEvent<HTMLDivElement>) {
  if (event.button || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
  const link = event.target instanceof Element ? event.target.closest('a') : null
  const card = link?.closest<HTMLElement>('[data-resource-slug]')
  if (!link || !card || link.pathname !== pathFor(card.dataset.resourceSlug!)) return
  const flCard = {
    slug: card.dataset.resourceSlug,
    y: card.getBoundingClientRect().top,
    width: innerWidth,
    keyboard: event.detail === 0,
  }
  window.history.replaceState({ ...window.history.state, flCard }, '')
}

function useReturningCard(pending: boolean) {
  const moved = useRef(false)
  useLayoutEffect(() => {
    const state = window.history.state
    const saved = state?.flCard
    if (!saved || saved.width !== innerWidth || window.location.hash) return
    if (typeof saved.slug !== 'string' || !Number.isFinite(saved.y)) return
    const card = document.querySelector<HTMLElement>(
      '.fl-results [data-resource-slug="' + CSS.escape(saved.slug) + '"]',
    )
    const events = ['wheel', 'pointerdown', 'touchstart', 'keydown'] as const
    if (pending) {
      moved.current = false
      const mark = () => {
        moved.current = true
      }
      for (const name of events) window.addEventListener(name, mark, { passive: true })
      return () => {
        for (const name of events) window.removeEventListener(name, mark)
      }
    }
    if (moved.current || !card) return
    let cancelled = false
    const cancel = () => {
      cancelled = true
    }
    for (const name of events) window.addEventListener(name, cancel, { passive: true })
    const restore = () => {
      if (cancelled || !card.isConnected || saved.width !== innerWidth) return
      // Resume keyboard navigation at the original title without changing the
      // viewport. A pointer action or an intervening Tab always takes priority.
      if (saved.keyboard && document.activeElement === document.body) {
        card.querySelector<HTMLAnchorElement>('.fl-card-title a')?.focus({ preventScroll: true })
      }
      const drift = card.getBoundingClientRect().top - saved.y
      if (Math.abs(drift) > 1) window.scrollBy({ top: drift, behavior: 'instant' })
    }
    const frame = requestAnimationFrame(() => {
      restore()
      void document.fonts.ready.then(restore)
    })
    return () => {
      cancel()
      cancelAnimationFrame(frame)
      for (const name of events) window.removeEventListener(name, cancel)
    }
  }, [pending])
}

// A filter can change routes and replace the hero above the toolbar. Keep
// the filter under the pointer, even when the two headings wrap differently.
// Only a regular click owns the next commit. Hash links, history traversal,
// and a reader who scrolled while waiting keep their usual behaviour.
type FilterPosition = {
  path: string
  at: number
  top: number
  width: number
  y: number
  left: number
  keyboard: boolean
  stage: boolean
  format: string | null
  page: string | null
}
let nextFilter: FilterPosition | undefined

function rememberFilter(event: React.MouseEvent<HTMLAnchorElement>, native = false) {
  if (
    event.defaultPrevented ||
    event.button ||
    event.ctrlKey ||
    event.metaKey ||
    event.altKey ||
    event.shiftKey
  )
    return
  const link = event.currentTarget
  const strip = link.parentElement
  const bar = link.closest('.fl-toolbar')
  if (!strip || !bar) return
  if (link.pathname + link.search === location.pathname + location.search) {
    nextFilter = undefined
    event.preventDefault()
    return
  }
  // Never persist search text or attribution parameters.
  const params = new URLSearchParams(link.search)
  const position = {
    format: params.get('type'),
    page: params.get('page'),
    path: link.pathname,
    at: Date.now(),
    top: bar.getBoundingClientRect().top,
    width: innerWidth,
    y: scrollY,
    left: strip.scrollLeft,
    keyboard: event.detail === 0,
    stage: strip.classList.contains('fl-stage-chips'),
  }
  if (native) {
    try {
      sessionStorage.setItem('noumi:library-filter', JSON.stringify(position))
      const target = new URL(link.href)
      target.hash = 'fl-filter'
      event.preventDefault()
      location.assign(target)
    } catch {
      /* Leave the original link usable if tab storage is unavailable. */
    }
  } else {
    nextFilter = position
  }
}

export function FilterResources({
  context,
  initial,
  stage,
  version,
  stages,
  formats,
  sections,
  placeholder,
  preset = '',
  typeLinks,
  intro,
  allTitle = 'All resources',
}: {
  context: ListingContext
  initial: BrowseView
  stage: string
  version: string
  typeLinks: Record<string, string>
  intro?: ReactNode
  allTitle?: string
  stages: readonly StageLink[]
  formats: readonly FormatOption[]
  sections: readonly Section[]
  placeholder: string
  preset?: string
}) {
  const routeParams = useSearchParams()
  // A second keystroke can arrive before Next has published the previous URL.
  // Paint the edit in this input event. Once the router catches up, links and
  // Back/Forward are authoritative again, even when the current query is empty.
  const [edit, setEdit] = useState<{ base: typeof routeParams; value: URLSearchParams }>()
  const params = edit?.base === routeParams ? edit.value : routeParams
  const query = params.get('q') || ''
  const type = formats.find((f) => f.key === params.get('type'))?.key || preset
  const ready = useHydrated()
  const input = useRef<HTMLInputElement>(null)
  const filtersRef = useRef<HTMLDivElement>(null)
  const composing = useRef(false)
  const pathname = usePathname()
  const filterRoute = stage || type
  const filterPage = routeParams.get('page')

  useEffect(() => {
    const forget = () => {
      nextFilter = undefined
    }
    window.addEventListener('popstate', forget)
    window.addEventListener('pagehide', forget)
    return () => {
      window.removeEventListener('popstate', forget)
      window.removeEventListener('pagehide', forget)
    }
  }, [])

  useLayoutEffect(() => {
    const saved = nextFilter
    const root = filtersRef.current
    if (!root) return
    const current = new URLSearchParams(location.search)
    if (
      !saved ||
      location.pathname !== saved.path ||
      saved.format !== current.get('type') ||
      saved.page !== current.get('page')
    ) {
      const bar = root as HTMLElement & { releaseHeight?: () => void }
      return () => {
        bar.releaseHeight?.()
      }
    }
    nextFilter = undefined
    if (
      location.hash ||
      Date.now() - saved.at > 30000 ||
      saved.width !== innerWidth ||
      Math.abs(scrollY - saved.y) > 1
    )
      return
    const bar = root.querySelector<HTMLElement>('.fl-toolbar')
    const strip = bar?.querySelector<HTMLElement>(saved.stage ? '.fl-stage-chips' : '.fl-seg')
    if (!bar || !strip) return
    strip.scrollLeft = saved.left
    if (saved.keyboard)
      strip.querySelector<HTMLElement>('[aria-current="page"]')?.focus({ preventScroll: true })
    const delta = bar.getBoundingClientRect().top - saved.top
    // At the top of the document the browser cannot scroll up any further.
    // Reserve only that shortfall, until the viewport or the hero changes.
    const hero = root.closest('main')?.querySelector<HTMLElement>('.fl-hero')
    if (hero && scrollY + delta < -1) {
      hero.style.minBlockSize = saved.top + 'px'
      const reset = () => {
        hero.style.removeProperty('min-block-size')
      }
      const resize = () => {
        if (innerWidth !== saved.width) reset()
      }
      window.addEventListener('resize', resize)
      if (scrollY) window.scrollTo({ top: 0, behavior: 'instant' })
      return () => {
        window.removeEventListener('resize', resize)
        reset()
      }
    }
    if (Math.abs(delta) > 1) window.scrollBy({ top: delta, behavior: 'instant' })
  }, [pathname, filterRoute, filterPage])

  useLayoutEffect(() => {
    const bar = filtersRef.current
    if (!bar) return
    if (ready) bar.dispatchEvent(new Event('fl-ready'))
    for (const strip of bar.querySelectorAll<HTMLElement>('.fl-seg, .fl-stage-chips')) {
      const active = strip.querySelector<HTMLElement>(
        '[aria-current="page"], [aria-pressed="true"]',
      )
      if (!active || strip.scrollWidth <= strip.clientWidth) continue
      const bounds = strip.getBoundingClientRect()
      const pos = active.getBoundingClientRect()
      if (pos.left < bounds.left || pos.right > bounds.right) {
        strip.scrollLeft += pos.left + pos.width / 2 - bounds.left - bounds.width / 2
      }
    }
  }, [type, stages, ready])

  const applyFilters = useCallback(
    (value: string, format = type, reset = false) => {
      if (input.current && input.current.value !== value) input.current.value = value
      const url = new URL(window.location.href)
      if (value) url.searchParams.set('q', value)
      else url.searchParams.delete('q')
      if (format && format !== preset) url.searchParams.set('type', format)
      else url.searchParams.delete('type')
      if (reset) url.searchParams.delete('stage')
      url.searchParams.delete('page')
      url.hash = ''
      // Next exposes the new query to useSearchParams without fetching on each keystroke.
      window.history.replaceState(null, '', url)
      setEdit({ base: routeParams, value: url.searchParams })
    },
    [preset, routeParams, type],
  )

  const didSyncSearch = useRef(false)
  useEffect(() => {
    const field = input.current
    // An edit can happen in the server-rendered field before React takes
    // over, even if the reader has already tabbed out. Adopt it once, after
    // the router has installed its history listeners. Later visits use the URL.
    if (field && !didSyncSearch.current) {
      didSyncSearch.current = true
      const draft = field.value
      if (!composing.current && draft !== field.defaultValue && draft !== query) {
        const address = window.location.href
        queueMicrotask(() => {
          if (
            input.current === field &&
            field.value === draft &&
            !composing.current &&
            window.location.href === address
          )
            applyFilters(draft)
        })
        return
      }
    }
    // Clear keeps focus, including after Back. Restore the query only after
    // the router catches up, without overwriting newer input or moving its caret.
    if (
      field &&
      !composing.current &&
      field.value !== query &&
      (new URLSearchParams(window.location.search).get('q') || '') === query
    )
      field.value = query
    const hash = window.location.hash
    if (hash !== '#resource-list' && hash !== '#browse' && hash !== '#fl-start') return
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
  }, [applyFilters, params, query])

  const id = useId()
  const rawPage = params.get('page')
  const { view, interrupted, slow, tryAgain } = useResults(
    initial,
    version,
    { query, type, rawPage },
    preset,
    stage,
  )
  const { cards, counts, total, count, filtered: filtering, page, pages, start, end } = view
  const personal = Boolean(query || params.get('type') || params.get('stage') || (stage && rawPage))
  const info = !personal && rawPage && context.numbered ? context.numbered : context.base
  useListingHead(info, personal ? 'noindex, follow' : context.robots)
  // Reuse the same grouping for the visible sections, their navigation and
  // structured data. This keeps their counts and order in sync on each edit.
  const grouped = useMemo(() => {
    const groups = new Map<string, typeof cards>()
    if (sections.length && !view.filtered) {
      for (const item of cards) {
        const group = groups.get(item.section)
        if (group) group.push(item)
        else groups.set(item.section, [item])
      }
    }
    return groups
  }, [sections, cards, view.filtered])
  const graph = useMemo(() => {
    const list =
      sections.length && !view.filtered
        ? sections.flatMap((section) => grouped.get(section.key) ?? [])
        : view.cards
    const graph = listingGraph(
      context,
      info,
      !view.filtered && view.page === 1,
      list.map((item) => item.card),
    )
    return { __html: JSON.stringify(graph).replace(/</g, '\\u003c') }
  }, [context, info, view, sections, grouped])
  const pending = view.query !== query || view.type !== type || view.rawPage !== rawPage
  useReturningCard(pending)
  const warmSearch = () => {
    if (navigator.onLine === false) return
    if (interrupted) tryAgain()
    else void loadRows(version).catch(() => {})
  }
  const editSearch = (value: string) => {
    if (interrupted && navigator.onLine !== false) tryAgain()
    applyFilters(value)
  }
  const hoverSearch = (event: React.PointerEvent) => {
    if (!interrupted && event.pointerType === 'mouse' && !constrainedConnection()) warmSearch()
  }
  const filters = new URLSearchParams()
  if (query.trim()) filters.set('q', query.trim())
  if (type && type !== preset) filters.set('type', type)
  const stageFilters = new URLSearchParams(filters)
  if (type) stageFilters.set('type', type)
  // With scripts disabled, server links still land on the filters. Client
  // navigation deliberately has no fragment so it never triggers #browse.
  const filterAnchor = ready ? '' : '#browse'
  const collectionHref = (key: string) =>
    typeLinks[key] +
    (query.trim()
      ? (typeLinks[key].includes('?') ? '&' : '?') + 'q=' + encodeURIComponent(query.trim())
      : '') +
    filterAnchor
  const stageHref = (s: StageLink) => {
    if (!s.key) return collectionHref(type)
    return s.href + (stageFilters.size ? '?' + stageFilters.toString() : '') + filterAnchor
  }
  const currentStage = stages.find((entry) => entry.current)
  const filterHref = (value: string, format = preset) => {
    const local = new URLSearchParams()
    if (value.trim()) local.set('q', value.trim())
    if (format && format !== preset) local.set('type', format)
    return (currentStage?.href ?? '') + (local.size ? '?' + local.toString() : '') + '#browse'
  }
  // The address already contains the live query. A GET to the same URL
  // with just #browse added can be a fragment navigation, not a server request.
  const openResults = (value: string) => {
    if (navigator.onLine === false) return
    const url = new URL(window.location.href)
    if (value.trim()) url.searchParams.set('q', value.trim())
    else url.searchParams.delete('q')
    url.searchParams.delete('page')
    url.hash = 'browse'
    window.history.replaceState(window.history.state, '', url)
    window.location.reload()
  }
  function follow(
    event: React.MouseEvent<HTMLAnchorElement>,
    value: string,
    format = preset,
    focus = false,
  ) {
    if (event.button || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
    if (interrupted && !focus && navigator.onLine !== false && format !== type)
      return rememberFilter(event, true)
    event.preventDefault()
    if (interrupted && navigator.onLine !== false) tryAgain()
    applyFilters(value, format, format === preset)
    if (focus) input.current?.focus({ preventScroll: true })
  }
  const grid = (list: typeof cards) => (
    <div className="fl-grid">
      {list.map((item) => (
        <div key={item.slug} className="fl-cell">
          <Card item={item.card} priority={item.priority && view.filtered} anchor />
        </div>
      ))}
    </div>
  )
  return (
    <div ref={filtersRef} className="fl-browse" id="browse" tabIndex={-1}>
      <script
        data-index={stage ? undefined : version}
        dangerouslySetInnerHTML={{ __html: keepEarlySearch }}
      />
      <script type="application/ld+json" dangerouslySetInnerHTML={graph} />
      <div className="fl-toolbar">
        <div className="fl-search-row">
          <form
            className="fl-search-field"
            role="search"
            method="get"
            action="#browse"
            onSubmit={(event) => {
              event.preventDefault()
              const value = input.current?.value ?? ''
              if (pending && navigator.onLine !== false) openResults(value)
              else applyFilters(value)
            }}
          >
            {type && type !== preset && <input type="hidden" name="type" value={type} />}
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none">
              <circle cx="10.8" cy="10.8" r="6.6" stroke="currentColor" strokeWidth="1.7" />
              <path d="m16 16 4 4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
            <label className="fl-search-hit" htmlFor={id}>
              <span className="fl-sr">{placeholder}</span>
            </label>
            <input
              id={id}
              type="search"
              ref={input}
              placeholder={stage ? placeholder : 'Search resources'}
              defaultValue={query}
              autoComplete="off"
              name="q"
              onFocus={warmSearch}
              onPointerEnter={hoverSearch}
              onCompositionStart={() => {
                composing.current = true
              }}
              onCompositionEnd={(e) => {
                composing.current = false
                editSearch(e.currentTarget.value)
              }}
              onChange={(e) => {
                if (!composing.current) editSearch(e.currentTarget.value)
              }}
              data-resource-search
            />
            {query && (
              <a
                className="fl-field-clear"
                aria-label="Clear search"
                href={filterHref('', type)}
                onClick={(event) => follow(event, '', type, true)}
              >
                <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12">
                  <path
                    d="M2 2l8 8M10 2l-8 8"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                </svg>
              </a>
            )}
          </form>
          <div className="fl-seg" role="group" aria-label="Filter by type">
            {[{ key: '', label: 'All' }, ...formats].map((f) =>
              !stage ? (
                <BrowseLink
                  key={f.key}
                  href={collectionHref(f.key)}
                  scroll={false}
                  onClick={rememberFilter}
                  aria-current={type === f.key ? 'page' : undefined}
                >
                  {f.label}
                </BrowseLink>
              ) : (
                <a
                  key={f.key}
                  href={filterHref(query, type === f.key ? '' : f.key)}
                  aria-current={type === f.key ? 'page' : undefined}
                  onFocus={interrupted ? undefined : warmSearch}
                  onPointerEnter={hoverSearch}
                  onClick={(event) => follow(event, query, type === f.key ? '' : f.key)}
                >
                  {f.label}
                </a>
              ),
            )}
          </div>
        </div>
        <nav className="fl-stage-chips" aria-label="Browse by stage">
          {stages.map((s) => (
            <BrowseLink
              key={s.href}
              href={stageHref(s)}
              scroll={false}
              onClick={rememberFilter}
              aria-current={s.current ? 'page' : undefined}
            >
              {s.label}
              <span className="fl-chip-count">{s.key ? counts[s.key] || 0 : total}</span>
            </BrowseLink>
          ))}
        </nav>
      </div>
      {interrupted ? (
        <div className="fl-status" role="status">
          <span>Search interrupted. We’ll try again when you reconnect.</span>
          <button type="button" className="fl-reset" onClick={tryAgain}>
            Retry
          </button>
        </div>
      ) : slow ? (
        <div className="fl-status" role="status">
          <span>Still searching…</span>
          <a
            className="fl-reset"
            href={filterHref(query, type)}
            onClick={(event) => {
              if (event.button || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey)
                return
              event.preventDefault()
              openResults(query)
            }}
          >
            Open results
          </a>
        </div>
      ) : pending ? (
        <div className="fl-status" role="status">
          Searching resources…
        </div>
      ) : (
        filtering && (
          <div className="fl-status" role="status" aria-live="polite">
            <span>
              {count} {count === 1 ? 'result' : 'results'}
              {query.trim() ? (
                <>
                  {' '}
                  for <strong>{query.trim()}</strong>
                </>
              ) : null}
            </span>
            <a
              className="fl-reset"
              href={filterHref('')}
              onClick={(event) => follow(event, '', preset, true)}
            >
              Reset
            </a>
          </div>
        )
      )}
      <div className="fl-results" onClickCapture={rememberCard} aria-busy={pending || undefined}>
        {pending && count === 0 ? null : count === 0 ? (
          <div className="fl-empty">
            <h2>No matching resources found</h2>
            <p>
              {needsAnotherTool(query)
                ? 'You can download templates, skills, guides and examples here. The library cannot process files, write or send proposals for you, or recommend a purchase.'
                : /\b(?:editable|blank|can (?:edit|modify|customi[sz]e))\b/i.test(query)
                  ? 'No editable template matches this search. Try a different title or clear the filters.'
                  : 'Try a broader search or clear the filters to see more resources.'}
            </p>
            {view.suggestions?.length ? (
              <div className="fl-empty-actions">
                {view.suggestions.map((w) => (
                  <a
                    key={w}
                    href={filterHref(w)}
                    onClick={(event) => follow(event, w, preset, true)}
                  >
                    {w}
                  </a>
                ))}
              </div>
            ) : null}
          </div>
        ) : !filtering && sections.length > 0 ? (
          <>
            {sections.length > 1 && (
              <BrowseMenu
                group={id}
                className="fl-jump"
                label={
                  <>
                    <svg
                      aria-hidden="true"
                      width="18"
                      height="18"
                      viewBox="0 0 20 20"
                      stroke="currentColor"
                      fill="none"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    >
                      <path d="M7 5h10M7 10h10M7 15h10M3 5h.1M3 10h.1M3 15h.1" />
                    </svg>
                    Jump to section
                  </>
                }
              >
                <nav className="fl-subnav" aria-label="Jump to section">
                  {sections.map((sec) => {
                    const size = grouped.get(sec.key)?.length ?? 0
                    return (
                      size > 0 && (
                        <a key={sec.key} href={'#' + sec.key.replace('.', '-')}>
                          {sec.title}
                          <span className="fl-chip-count">{size}</span>
                        </a>
                      )
                    )
                  })}
                </nav>
              </BrowseMenu>
            )}
            {sections.map((sec) => {
              const list = grouped.get(sec.key) ?? []
              if (!list.length) return null
              return (
                <section
                  className="fl-group"
                  tabIndex={-1}
                  aria-labelledby={id + sec.key}
                  key={sec.key}
                  id={sec.key.replace('.', '-')}
                >
                  <header className="fl-group-head">
                    <div>
                      <h2 id={id + sec.key}>{sec.title}</h2>
                      <p>{sec.text}</p>
                    </div>
                  </header>
                  {grid(list)}
                </section>
              )
            })}
          </>
        ) : (
          <>
            {!filtering && page === 1 && intro}
            <section
              className="fl-group"
              id="resource-list"
              tabIndex={-1}
              aria-labelledby={id + 'all'}
            >
              {(pending && filtering) || (!filtering && intro) || pages > 1 ? (
                <header className="fl-group-head fl-list-heading">
                  <h2 id={id + 'all'}>
                    {pending && filtering
                      ? 'Previous results'
                      : view.query.trim()
                        ? 'Search results'
                        : filtering
                          ? (formats.find((f) => f.key === view.type)?.label ?? allTitle)
                          : allTitle}
                  </h2>
                  {!pending && pages > 1 && (
                    <span className="fl-range">
                      {start + 1}–{end} of {count}
                    </span>
                  )}
                </header>
              ) : (
                <h2 id={id + 'all'} className="fl-sr">
                  Results
                </h2>
              )}
              {grid(cards)}
              {!pending && pages > 1 && (
                <ResourcePager page={page} pages={pages} filters={filters.toString()} />
              )}
            </section>
          </>
        )}
      </div>
    </div>
  )
}

// Also check on mount: an SSR image can fail before React attaches onError.
function recoverThumb(image: HTMLImageElement | null, original: string, spare?: string) {
  if (!image?.complete || image.naturalWidth) return
  if (image.srcset && image.currentSrc !== image.src) {
    image.removeAttribute('srcset')
  } else if (spare) {
    // Single-page files share the large preview. If it fails, the independent
    // thumbnail can still be shown. Never cycle between two broken URLs.
    if (image.getAttribute('src') === spare) {
      image.dataset.unavailable = 'true'
      return
    }
    image.removeAttribute('srcset')
    image.dataset.retryPreview = original
    image.src = spare
  } else if (image.getAttribute('src') !== original) {
    image.dataset.thumbnail = image.getAttribute('src')!
    image.src = original
  } else {
    image.dataset.unavailable = 'true'
  }
}

// Retry failed thumbnails in their original order after a disconnect.
function retryThumbs(root: HTMLElement | null) {
  root
    ?.querySelectorAll<HTMLImageElement>('.fl-thumb-frame img[data-unavailable]')
    .forEach((image) => {
      if (image.complete && !image.naturalWidth)
        image.src = image.dataset.retryPreview || image.dataset.thumbnail || image.src
    })
}

// Track the displayed image only. Cached previews need no state update or
// loading flash. A page change detaches listeners and cancels the old timer.
function usePreviewImage(src: string) {
  const [broken, setBroken] = useState('')
  const [pending, setPending] = useState('')
  const watch = useCallback(
    (image: HTMLImageElement | null) => {
      if (!image) return
      // Use only a loaded thumbnail of this exact page and aspect ratio.
      // No new transfer, no old page under a new page number.
      if (!image.complete) {
        const thumbURL = image.src.replace(/\.webp$/, '-thumb.webp')
        const gallery = image.closest('.fl-gallery')
        const thumbs = gallery?.querySelectorAll<HTMLImageElement>('.fl-thumb-frame img')
        const width = Number(image.getAttribute('width'))
        const height = Number(image.getAttribute('height'))
        const thumb =
          thumbs &&
          Array.from(thumbs).find(
            (t) =>
              t.complete &&
              t.naturalWidth &&
              t.currentSrc === thumbURL &&
              Math.abs(t.naturalWidth - (t.naturalHeight * width) / height) < 2,
          )
        if (thumb) {
          image.style.background =
            'center / contain no-repeat url(' + JSON.stringify(thumb.currentSrc) + ')'
          image.style.color = 'transparent'
        }
      }
      let waiting = false
      const settled = () => {
        image.style.removeProperty('background')
        image.style.removeProperty('color')
        window.clearTimeout(timer)
        if (waiting) {
          waiting = false
          setPending('')
        }
      }
      const failed = () => {
        // The original is still available if the small rendition is missing.
        if (image.srcset && image.currentSrc !== image.src) {
          image.removeAttribute('srcset')
          return
        }
        settled()
        setBroken(src)
      }
      const timer = image.complete
        ? undefined
        : window.setTimeout(() => {
            waiting = true
            setPending(src)
          }, 280)
      image.addEventListener('load', settled)
      image.addEventListener('error', failed)
      if (image.complete && !image.naturalWidth) failed()
      return () => {
        image.removeEventListener('load', settled)
        image.removeEventListener('error', failed)
        settled()
      }
    },
    [src],
  )
  return {
    failed: broken === src,
    message: pending === src ? 'Loading preview…' : '',
    retry: () => setBroken(''),
    image: { ref: watch },
  }
}

function RetryPreview({ onRetry, ratio }: { onRetry: () => void; ratio?: string }) {
  return (
    <div className="fl-retry" role="status" style={ratio ? { aspectRatio: ratio } : undefined}>
      <p>We couldn’t load this page.</p>
      <button type="button" className="fl-btn fl-btn-secondary" onClick={onRetry}>
        Retry preview
      </button>
    </div>
  )
}

function PreviewReader({
  pages,
  alts,
  sizes,
  labels,
  start,
  onDismiss,
}: {
  pages: string[]
  alts: string[]
  sizes: [number, number][]
  labels: string[]
  start: number
  onDismiss: (page: number) => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const viewport = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; y: number } | null>(null)
  const center = useRef<{ x: number; y: number } | null>(null)
  const [page, setPage] = useState(start)
  const [width, height] = sizes[page]
  const wide = width >= height
  const [zoom, setZoom] = useState<number | null>(
    wide ? 100 : Math.min(100, Math.max(65, Math.ceil(94000 / width))),
  )
  const count = pages.length
  const prevButton = useRef<HTMLButtonElement>(null)
  const nextButton = useRef<HTMLButtonElement>(null)
  const returnFocus = useRef<'previous' | 'next' | null>(null)
  useLayoutEffect(() => {
    if (!returnFocus.current) return
    const button = returnFocus.current === 'previous' ? prevButton : nextButton
    button.current?.focus({ preventScroll: true })
    returnFocus.current = null
  }, [page])
  const preview = usePreviewImage(pages[page])
  const intent = usePreviewIntent(pages[page], viewport, undefined, false, count < 2)
  function turnPage(delta: -1 | 1) {
    const target = page + delta
    if (target < 0 || target >= count) return
    if (target === 0 && document.activeElement === prevButton.current) returnFocus.current = 'next'
    if (target === count - 1 && document.activeElement === nextButton.current)
      returnFocus.current = 'previous'
    setPage(target)
  }
  const previous = () => turnPage(-1)
  const next = () => turnPage(1)

  useLayoutEffect(() => {
    const el = dialog.current!
    const root = document.documentElement
    const overflow = root.style.overflow
    const trigger = document.activeElement
    el.showModal()
    root.style.overflow = 'hidden'
    return () => {
      el.close()
      root.style.overflow = overflow
      if (trigger instanceof HTMLElement && trigger.isConnected)
        trigger.focus({ preventScroll: true })
    }
  }, [])

  useLayoutEffect(() => {
    const box = viewport.current!
    const point = center.current
    box.scrollLeft = point ? point.x * box.scrollWidth - box.clientWidth / 2 : 0
    box.scrollTop = point ? point.y * box.scrollHeight - box.clientHeight / 2 : 0
    center.current = null
  }, [page, zoom])

  function changeZoom(delta: number) {
    const box = viewport.current!
    const current = zoom ?? Math.round((100 * box.clientWidth) / width)
    const target = delta ? Math.max(20, Math.min(200, current + delta)) : zoom === null ? 100 : null
    if (target === zoom) return
    center.current = {
      x: (box.scrollLeft + box.clientWidth / 2) / box.scrollWidth,
      y: (box.scrollTop + box.clientHeight / 2) / box.scrollHeight,
    }
    setZoom(target)
  }

  return (
    <dialog
      ref={dialog}
      className="fl-reader"
      aria-label="Document reader"
      onCancel={(e) => {
        e.preventDefault()
        onDismiss(page)
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onDismiss(page)
      }}
      onKeyDown={(e) => {
        if (e.altKey || e.metaKey || e.ctrlKey) return
        if (e.key === 'ArrowLeft' && e.target !== viewport.current) previous()
        if (e.key === 'ArrowRight' && e.target !== viewport.current) next()
        if (e.key === '+' || e.key === '=') changeZoom(15)
        if (e.key === '-') changeZoom(-15)
      }}
    >
      <div className="fl-reader-head">
        <span className="fl-reader-title" aria-live="polite">
          {labels[page]}
        </span>
        {count > 1 && (
          <div className="fl-reader-pager">
            <button
              ref={prevButton}
              {...intent(pages[page - 1])}
              type="button"
              aria-label="Previous page"
              disabled={!page}
              onClick={previous}
            >
              <IconChevron size={18} />
            </button>
            <span>
              {page + 1} / {count}
            </span>
            <button
              ref={nextButton}
              {...intent(pages[page + 1])}
              type="button"
              aria-label="Next page"
              disabled={page === count - 1}
              onClick={next}
            >
              <IconChevron size={18} />
            </button>
          </div>
        )}
        <div className="fl-reader-scale">
          {/* Keep keyboard focus at the limits. changeZoom ignores requests past them. */}
          <button
            type="button"
            aria-label="Zoom out"
            aria-disabled={zoom === 20}
            onClick={() => changeZoom(-15)}
          >
            −
          </button>
          <button
            type="button"
            aria-label={zoom === null ? 'Actual size' : 'Fit to width'}
            title={zoom === null ? 'Actual size' : 'Fit to width'}
            onClick={() => changeZoom(0)}
          >
            {zoom === null ? 'Fit' : zoom + '%'}
          </button>
          <button
            type="button"
            aria-label="Zoom in"
            aria-disabled={zoom === 200}
            onClick={() => changeZoom(15)}
          >
            +
          </button>
        </div>
        <a
          className="fl-reader-original"
          href={pages[page]}
          target="_blank"
          rel="noopener"
          aria-label="Open original image in new tab"
        >
          Image <IconExternal />
        </a>
        <button
          type="button"
          className="fl-reader-close"
          aria-label="Close preview"
          onClick={() => onDismiss(page)}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            width="20"
            height="20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          >
            <path d="M4 4l12 12M16 4 4 16" />
          </svg>
        </button>
      </div>
      <div
        className="fl-reader-viewport"
        tabIndex={0}
        aria-label="Scroll to read"
        ref={viewport}
        onPointerDown={(e) => {
          if (e.pointerType !== 'mouse' || e.button || !(e.target instanceof HTMLImageElement))
            return
          const box = e.currentTarget
          drag.current = { x: box.scrollLeft + e.clientX, y: box.scrollTop + e.clientY }
          box.setPointerCapture(e.pointerId)
        }}
        onPointerMove={(e) => {
          if (!drag.current || !e.currentTarget.hasPointerCapture(e.pointerId)) return
          e.currentTarget.scrollLeft = drag.current.x - e.clientX
          e.currentTarget.scrollTop = drag.current.y - e.clientY
        }}
        onLostPointerCapture={() => {
          drag.current = null
        }}
      >
        {preview.failed ? (
          <RetryPreview
            onRetry={() => {
              viewport.current?.focus({ preventScroll: true })
              preview.retry()
            }}
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={pages[page]}
            {...preview.image}
            src={pages[page]}
            alt={alts[page]}
            fetchPriority="high"
            decoding="async"
            draggable={false}
            width={width}
            height={height}
            style={{ width: zoom === null ? '100%' : (width * zoom) / 100 }}
          />
        )}
      </div>
      <span className="fl-preview-status" role="status" aria-atomic="true">
        {preview.message}
      </span>
    </dialog>
  )
}

/* ---------- detail gallery: the real file, with page thumbnails ---------- */
type PreviewPage = {
  src: string
  alt: string
  size: [number, number]
  viewHeight?: number
  filename: string
  format: string
  sheet?: string
}
type PreviewFile = { name: string; pages: PreviewPage[] }

// A file selector changes the document. A thumbnail changes the page in that document.
// Images from the same gallery stay together, even when their source names differ.
function previewFiles({
  pages,
  alts,
  sizes,
  viewHeights,
  files,
  labels,
  chrome,
}: GalleryProps): PreviewFile[] {
  // Pages of the same size share the tallest measured content extent.
  // Switching files must not move the caption or clip content on a longer page.
  const sharedHeight = new Map<string, number>()
  sizes.forEach(([width, height], index) => {
    const key = width + '/' + height
    sharedHeight.set(key, Math.max(sharedHeight.get(key) ?? 0, viewHeights?.[index] ?? height))
  })
  const groups = new Map<string, PreviewFile>()
  for (const [index, src] of pages.entries()) {
    const filename = files?.[index] || chrome.file
    const format = files?.[index]?.split('.').pop()?.toUpperCase() || chrome.format
    const [title, sheetName] = labels?.[index]?.split(' · ') ?? []
    const name = title
      ?.replace(/ [0-9]+$/, '')
      .replace(/^(Example|Filled example)$/, 'Worked example')
      .replace(/^(Template|Original \(blank\))$/, 'Blank template')
    const key = name ? filename : chrome.file
    const group = groups.get(key) ?? { name: name || 'Preview', pages: [] as PreviewPage[] }
    group.pages.push({
      src,
      alt: alts[index],
      size: sizes[index],
      viewHeight: sharedHeight.get(sizes[index].join('/')),
      filename,
      format,
      sheet:
        format === 'XLSX'
          ? sheetName || (filename === chrome.file ? (chrome.activeSheet ?? undefined) : undefined)
          : undefined,
    })
    groups.set(key, group)
  }
  const result = Array.from(groups.values())
  const example = result.findIndex(
    (group) =>
      group.name === 'Worked example' ||
      group.name === 'Worked brief' ||
      group.name === 'Worked analysis',
  )
  if (example > 0) result.unshift(...result.splice(example, 1))
  return result
}

// The preview is inset by at least 40px of page gutters and 20px of frame.
// Larger displays and the zoomable reader always retain the original file.
const previewSizes = '(max-width: 780px) calc(100vw - 60px), 940px'
function previewCandidates(src: string) {
  return src.replace(/\.webp$/, '-720.webp') + ' 720w, ' + src + ' 1440w'
}

// A single pending timer and low-priority image serve the visible gallery.
// Explicit intent supersedes the automatic next page. The modal uses the
// same scheduler without automatic reads or compact renditions.
function usePreviewIntent(
  current: string,
  frame?: React.RefObject<HTMLDivElement | null>,
  next?: string,
  compact = false,
  suspended = false,
) {
  const queue = useRef<{
    enter: (element: HTMLElement, src: string, full: boolean, immediate: boolean) => void
    leave: (element: HTMLElement) => void
  } | null>(null)
  useEffect(() => {
    if (suspended) return
    const target = frame?.current
    let prepared: HTMLImageElement | undefined
    let timer: number | undefined
    let owner: HTMLElement | undefined
    let visible = false
    let observer: IntersectionObserver | undefined
    const canPrepare = () =>
      !document.hidden && !constrainedConnection() && navigator.onLine !== false
    const release = () => {
      prepared?.removeAttribute('src')
      prepared?.removeAttribute('srcset')
      prepared = undefined
    }
    const displayed = () => target?.querySelector<HTMLImageElement>('.fl-window-body img')
    const needsOriginal = () => {
      // Opening the reader needs a new image only when the small version won.
      const shown = displayed()
      return shown?.currentSrc && shown.currentSrc !== shown.src
    }
    const prepare = (src: string, full: boolean) => {
      if (!canPrepare() || (src === current && !needsOriginal())) return
      const responsive = compact && !full
      if (prepared?.getAttribute('src') === src && !!prepared.srcset === responsive) return
      release()
      observer?.disconnect()
      visible = false
      prepared = new Image()
      prepared.fetchPriority = 'low'
      if (responsive) {
        prepared.sizes = previewSizes
        prepared.srcset = previewCandidates(src)
      }
      prepared.src = src
      void prepared.decode?.().catch(() => {})
    }
    const schedule = () => {
      window.clearTimeout(timer)
      owner = undefined
      if (!next || !visible || !canPrepare()) return
      const shown = displayed()
      if (shown?.complete && shown.naturalWidth)
        timer = window.setTimeout(() => prepare(next, false), 100)
    }
    queue.current = {
      enter(element, src, full, immediate) {
        if (!canPrepare() || (src === current && !needsOriginal())) return
        window.clearTimeout(timer)
        owner = element
        if (immediate) {
          prepare(src, full)
          return
        }
        timer = window.setTimeout(() => {
          if (!element.isConnected || !element.matches(':hover')) {
            schedule()
            return
          }
          prepare(src, full)
        }, 140)
      },
      leave(element) {
        if (owner === element) schedule()
      },
    }
    // A slow, unrelated script must not hold up the next visible page.
    const onPreviewLoad = (event: Event) => {
      if (!owner && event.target === displayed()) schedule()
    }
    if (target && next && !constrainedConnection() && typeof IntersectionObserver !== 'undefined') {
      target.addEventListener('load', onPreviewLoad, true)
      observer = new IntersectionObserver((entries) => {
        visible = entries[entries.length - 1].isIntersecting
        if (!owner) schedule()
      })
      observer.observe(target)
    }
    const download = (event: Event) => {
      if (!(event.target instanceof Element && event.target.closest('a[download]'))) return
      observer?.disconnect()
      visible = false
      schedule()
      release()
    }
    document.addEventListener('click', download, true)
    document.addEventListener('visibilitychange', schedule)
    return () => {
      queue.current = null
      window.clearTimeout(timer)
      target?.removeEventListener('load', onPreviewLoad, true)
      document.removeEventListener('click', download, true)
      document.removeEventListener('visibilitychange', schedule)
      observer?.disconnect()
      // A click may have just adopted this request. Only cancel stale work.
      if (prepared) {
        const gallery = target?.closest('.fl-gallery')
        const active =
          gallery?.querySelector<HTMLImageElement>('.fl-reader[open] .fl-reader-viewport img') ??
          gallery?.querySelector<HTMLImageElement>('.fl-window-body img')
        if (active?.src !== prepared.src) release()
      }
    }
  }, [current, frame, next, compact, suspended])
  return (src?: string, full = false) => {
    if (!src || (src === current && (!full || !compact))) return {}
    return {
      onPointerEnter: (event: React.PointerEvent<HTMLElement>) => {
        if (event.pointerType === 'mouse')
          queue.current?.enter(event.currentTarget, src, full, false)
      },
      onPointerDown: (event: React.PointerEvent<HTMLElement>) => {
        if (
          event.button ||
          event.altKey ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          !event.isPrimary
        )
          return
        // A finger on the large preview is frequently the start of a scroll.
        if (
          event.pointerType === 'touch' &&
          event.currentTarget.classList.contains('fl-window-body')
        )
          return
        queue.current?.enter(event.currentTarget, src, full, true)
      },
      onPointerLeave: (event: React.PointerEvent<HTMLElement>) =>
        queue.current?.leave(event.currentTarget),
      onFocus: (event: React.FocusEvent<HTMLElement>) => {
        if (event.currentTarget.matches(':focus-visible'))
          queue.current?.enter(event.currentTarget, src, full, true)
      },
      onBlur: (event: React.FocusEvent<HTMLElement>) => queue.current?.leave(event.currentTarget),
    }
  }
}

type GalleryProps = {
  deferred?: boolean
  hasCompactPreview: boolean
  item: ResourceEventData
  pages: string[]
  alts: string[]
  sizes: [number, number][]
  files?: string[]
  labels?: string[]
  viewHeights?: number[]
  chrome: { file: string; format: string; activeSheet: string | null }
}

export function Gallery(props: GalleryProps) {
  const files = useMemo(() => previewFiles(props), [props])
  const [{ file, page }, select] = useState({ file: 0, page: 0 })
  const [reading, setReading] = useState(false)
  const { capture } = useOfficialAnalytics()
  const frame = useRef<HTMLDivElement>(null)
  const { name, pages } = files[file]
  const current = pages[page]
  const {
    filename,
    format,
    src,
    size: [width, height],
    viewHeight,
  } = current
  const label = (p: PreviewPage, index: number) => {
    if (pages.length === 1) return 'Preview'
    if (p.sheet) return p.sheet
    const unit = p.format === 'PPTX' ? 'Slide' : /^(PNG|SVG|JPG)$/.test(p.format) ? 'View' : 'Page'
    return unit + ' ' + (index + 1)
  }
  const caption = (p: PreviewPage, index: number) =>
    p.sheet
      ? (name === 'Preview' ? p.filename : name) + ' · ' + p.sheet
      : (name === 'Preview' ? p.filename : name) + (pages.length > 1 ? ' · ' + label(p, index) : '')
  const savedName = savedExample(props.item.slug, filename)
  const shortName =
    name
      .replace(/^Worked example$/, 'Example')
      .replace(/^Blank template$/, 'Template')
      .replace(/^Worked brief$/, 'Brief')
      .replace(/^Original (pack|PDF)$/, 'Original') +
    '.' +
    format.toLowerCase()
  const preview = usePreviewImage(src)
  const { hasCompactPreview } = props
  useEffect(() => {
    const reconnect = () => retryThumbs(frame.current)
    window.addEventListener('online', reconnect)
    return () => window.removeEventListener('online', reconnect)
  }, [])
  function retryPreview() {
    retryThumbs(frame.current)
    frame.current
      ?.querySelector<HTMLAnchorElement>('.fl-window-tools a')
      ?.focus({ preventScroll: true })
    preview.retry()
  }
  const intent = usePreviewIntent(
    src,
    frame,
    pages[page + 1]?.src,
    hasCompactPreview,
    reading || (props.pages.length === 1 && !hasCompactPreview),
  )
  const ratio = viewHeight && viewHeight < height ? width + ' / ' + viewHeight : undefined

  function openReader(e: React.MouseEvent<HTMLAnchorElement>) {
    capture('official_cta_clicked', { ...eventProps(props.item), action: 'open_resource_preview' })
    if (e.button || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return
    e.preventDefault()
    setReading(true)
  }
  function pageForFile(next: number) {
    const match = current.sheet ? files[next].pages.findIndex((p) => p.sheet === current.sheet) : -1
    return Math.max(0, match)
  }
  function chooseFile(e: React.MouseEvent<HTMLAnchorElement>, next: number) {
    if (e.button || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return
    e.preventDefault()
    if (next === file) return
    select({ file: next, page: pageForFile(next) })
  }
  function choosePage(next: number) {
    retryThumbs(frame.current)
    if (next === page) return
    select({ file, page: next })
    // The page starts at the same edge when its thumbnail is chosen further down the page.
    if (frame.current && frame.current.getBoundingClientRect().top < 0) {
      frame.current.scrollIntoView({ block: 'start', behavior: 'instant' })
    }
  }
  return (
    <div className="fl-gallery">
      {files.length > 1 && (
        <div className="fl-file-choice" role="group" aria-label="Preview file">
          {files.map((group, i) => (
            <a
              key={group.pages[0].filename}
              href={group.pages[0].src}
              target="_blank"
              rel="noopener"
              role="button"
              aria-pressed={file === i}
              {...intent(i === file ? undefined : group.pages[pageForFile(i)].src)}
              onClick={(e) => chooseFile(e, i)}
              onKeyDown={(e) => {
                if (e.key === ' ') {
                  e.preventDefault()
                  e.currentTarget.click()
                }
              }}
            >
              {group.name}
            </a>
          ))}
        </div>
      )}
      <div ref={frame} className="fl-stage-frame">
        <div
          className="fl-thumbs"
          data-count={pages.length}
          role="group"
          aria-label="Document preview pages"
        >
          {pages.map((p, i) => {
            const sameAsPreview = hasCompactPreview && pages.length === 1
            const thumbnail = p.src.replace(/\.webp$/, '-thumb.webp')
            const spare =
              pages.length === 1 && props.pages.length > 1 && thumbnail !== p.src
                ? thumbnail
                : undefined
            const thumb = (
              <>
                <span className="fl-thumb-frame" data-wide={p.size[0] >= p.size[1] || undefined}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    sizes={sameAsPreview ? previewSizes : undefined}
                    srcSet={sameAsPreview ? previewCandidates(p.src) : undefined}
                    src={pages.length === 1 ? p.src : thumbnail}
                    alt=""
                    loading="lazy"
                    ref={(image) => recoverThumb(image, p.src, spare)}
                    onLoad={(event) => {
                      delete event.currentTarget.dataset.unavailable
                    }}
                    onError={(event) => recoverThumb(event.currentTarget, p.src, spare)}
                    width={p.size[0]}
                    height={p.size[1]}
                  />
                </span>
                <span className="fl-thumb-caption">{label(p, i)}</span>
              </>
            )
            return pages.length === 1 ? (
              <span key={p.src} className="fl-thumb" aria-current="page">
                {thumb}
              </span>
            ) : (
              <button
                key={p.src}
                type="button"
                className="fl-thumb"
                aria-pressed={page === i}
                aria-label={label(p, i)}
                {...intent(p.src)}
                onClick={() => choosePage(i)}
              >
                {thumb}
              </button>
            )
          })}
        </div>
        <div className="fl-window">
          <div className="fl-window-bar">
            <FormatMark format={format} size={16} />
            <span
              className="fl-window-name"
              title={(savedName ?? filename) + (current.sheet ? ' · ' + current.sheet : '')}
            >
              <span className="fl-name-full">
                {savedName ? shortName + ' · ' + format : filename}
              </span>
              <span className="fl-name-short">{shortName}</span>
            </span>
            <span className="fl-window-tools">
              {pages.length > 1 && (
                <span className="fl-window-page" aria-live="polite" title="Position in preview">
                  <span className={name === 'Preview' ? 'fl-preview-prefix' : 'fl-sr'}>
                    Preview{' '}
                  </span>
                  {page + 1} / {pages.length}
                </span>
              )}
              <a
                href={src}
                target="_blank"
                rel="noopener"
                aria-haspopup="dialog"
                {...intent(src, true)}
                onClick={openReader}
              >
                Full size <IconExternal />
              </a>
            </span>
          </div>
          <span className="fl-preview-status" role="status" aria-atomic="true">
            {preview.message}
          </span>
          {preview.failed ? (
            <RetryPreview onRetry={retryPreview} ratio={ratio ?? width + ' / ' + height} />
          ) : (
            <a
              className="fl-window-body"
              style={ratio ? { aspectRatio: ratio, overflow: 'clip' } : undefined}
              href={src}
              target="_blank"
              rel="noopener"
              aria-haspopup="dialog"
              {...intent(src, true)}
              onClick={openReader}
              aria-label={'Enlarge ' + caption(current, page)}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                key={src}
                {...preview.image}
                sizes={hasCompactPreview ? previewSizes : undefined}
                srcSet={hasCompactPreview ? previewCandidates(src) : undefined}
                src={src}
                alt={current.alt}
                width={width}
                height={height}
                loading={props.deferred ? 'lazy' : undefined}
                fetchPriority={props.deferred ? 'low' : 'high'}
                decoding="async"
              />
            </a>
          )}
        </div>
      </div>
      {reading && (
        <PreviewReader
          start={page}
          pages={pages.map((p) => p.src)}
          alts={pages.map((p) => p.alt)}
          sizes={pages.map((p) => p.size)}
          labels={pages.map(caption)}
          onDismiss={(currentPage) => {
            if (currentPage !== page) select({ file, page: currentPage })
            setReading(false)
          }}
        />
      )}
    </div>
  )
}

/* Small file-type marks, drawn as plain letterforms rather than vendor logos. */
export function FormatMark({ format, size = 18 }: { format: string; size?: number }) {
  const { glyph, color } = fileFormat(format)
  return (
    <span
      className="fl-mark"
      aria-hidden="true"
      style={{ '--fl-mark': color, '--fl-mark-size': size + 'px' } as CSSProperties}
      data-long={glyph.length > 1 ? 'true' : undefined}
    >
      {glyph}
    </span>
  )
}

function PromptSheet({ item, lines = 9 }: { item: CoverData; lines?: number }) {
  return (
    <div className="fl-prompt-sheet" style={{ '--fl-lines': lines } as CSSProperties}>
      <p className="fl-prompt-text">{item.body}</p>
    </div>
  )
}

type CoverData = Pick<Resource, 'cover' | 'format' | 'coverOrient' | 'coverAlt' | 'body'> & {
  tint: string
}
export type CardData = CoverData &
  ResourceEventData & {
    title: string
    author: string
    kind: Resource['kind']
    download: string | null
    companionAction?: string
    downloadLabel: string
    shareSource?: 'share_link'
  }

// Preserve the position of the two tracks while the reader is below the hero.
export function CoverMotion({ children }: { children: ReactNode }) {
  const wall = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = wall.current
    if (!el || !('IntersectionObserver' in window)) return
    let visible = true
    const update = () => el.toggleAttribute('data-paused', !visible || document.hidden)
    const observer = new IntersectionObserver((entries) => {
      visible = entries[entries.length - 1].isIntersecting
      update()
    })
    observer.observe(el)
    document.addEventListener('visibilitychange', update)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', update)
    }
  }, [])
  return (
    <div className="fl-waterfall" ref={wall} aria-hidden="true">
      {children}
    </div>
  )
}

// Explicit slot widths keep a lazy image on its responsive candidate when
// the card is detached. With sizes="auto", Chromium can fall back to the
// 1200w original for every departing card during pagination or filtering.
const coverSlots = {
  wall: '(max-width: 1024px) 40vw, 195px',
  // Mini sheets occupy 46% of a stage card, with 24px between cards.
  mini: {
    portrait:
      '(max-width: 760px) calc(29.44vw - 11.77px), (max-width: 1024px) calc(13.55vw - 3.53px), min(114px, 9.03vw - 4.7px)',
    landscape:
      '(max-width: 760px) calc(39.56vw - 15.82px), (max-width: 1024px) calc(18.2vw - 4.74px), min(152px, 12.14vw - 6.32px)',
  },
  // Stage covers span 60% of the right-hand column (1fr of 2.1fr).
  // In the one-column layout the stack is capped at 520px.
  stack: {
    portrait:
      '(max-width: 1024px) min(200px, 38.4vw - 15.36px), calc((min(1200px, 92vw) - min(6vw, 96px)) * 0.18286)',
    landscape:
      '(max-width: 1024px) min(269px, 51.6vw - 20.64px), calc((min(1200px, 92vw) - min(6vw, 96px)) * 0.24572)',
  },
  next: '(max-width: 760px) 80vw, 460px',
  // .fl-shell, 32px grid gaps and the portrait/landscape sheet insets.
  portrait:
    '(max-width: 760px) calc(64vw - 25px), (max-width: 1100px) calc(29.45vw - 10px), min(243px, 19.63vw - 13px)',
  landscape:
    '(max-width: 760px) calc(86vw - 34px), (max-width: 1100px) calc(39.57vw - 13px), min(326px, 26.38vw - 18px)',
}

export function Cover({
  item,
  priority = false,
  slot,
}: {
  item: CoverData
  priority?: boolean
  slot?: 'wall' | 'mini' | 'stack' | 'next'
}) {
  const source = item.cover && assetFor(item.cover)
  const orientation = item.coverOrient === 'portrait' ? 'portrait' : 'landscape'
  const sizes =
    slot === 'mini' || slot === 'stack'
      ? coverSlots[slot][orientation]
      : coverSlots[slot ?? orientation]
  return (
    <div
      className="fl-cover"
      style={{ '--tint': item.tint } as CSSProperties}
      data-format={item.format}
      data-orient={item.coverOrient}
    >
      {source ? (
        <div className="fl-cover-sheet">
          {/* Curated from the actual downloadable file or a bundled example. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={recoverCover}
            onError={(event) => recoverCover(event.currentTarget)}
            src={source}
            srcSet={
              source.endsWith('/cover.webp')
                ? [240, 480, 800, 1200]
                    .map(
                      (width) =>
                        (width === 1200
                          ? source
                          : source.replace('cover.webp', 'cover-' + width + '.webp')) +
                        ' ' +
                        width +
                        'w',
                    )
                    .join(', ')
                : undefined
            }
            sizes={sizes}
            alt={item.coverAlt}
            width={1200}
            height={item.coverOrient === 'portrait' ? 920 : 800}
            loading={priority || slot === 'stack' ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : slot === 'stack' || slot === 'wall' ? 'auto' : 'low'}
            decoding="async"
          />
        </div>
      ) : (
        <PromptSheet item={item} />
      )}
    </div>
  )
}

function EmailTemplateLink({ item, compact }: { item: CardData; compact: boolean }) {
  const { capture } = useOfficialAnalytics()
  const placement = compact ? 'card' : 'detail'
  return (
    <a
      className="fl-btn fl-btn-primary"
      href={(compact ? pathFor(item.slug) : '') + '#email-template'}
      aria-label={compact ? 'Open template, ' + item.title : undefined}
      data-resource-action="preview"
      data-resource-placement={placement}
      onClick={(event) => {
        capture('official_cta_clicked', {
          ...eventProps(item),
          action: 'open_resource_preview',
          placement,
          cta_id: 'free_resource_email_template_' + placement,
          source_path: window.location.pathname,
        })
        if (compact || event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return
        // Re-select the template even if the fragment hasn't changed since the last visit.
        const tab = document.getElementById('email-template')
        tab?.click()
        tab?.focus({ preventScroll: true })
      }}
    >
      {compact ? <span className="fl-quick-label">Open template</span> : 'Use blank template'}
      <IconArrow />
    </a>
  )
}

export function PrimaryAction({ item, compact = false }: { item: CardData; compact?: boolean }) {
  if (item.format === 'Email') return <EmailTemplateLink item={item} compact={compact} />
  if (!item.download)
    return (
      <CopyResource
        item={item}
        body={item.body}
        fallback={pathFor(item.slug) + '#fl-prompt'}
        compact={compact}
      />
    )
  return (
    <ResourceAction
      item={item}
      label={compact ? item.downloadLabel + ', ' + item.title : undefined}
      notice={{ kind: item.kind, title: item.title, shareSource: item.shareSource }}
      action="download"
      placement={compact ? 'card' : 'detail'}
      href={assetFor(item.download)}
    >
      {compact ? <span className="fl-quick-label">Download</span> : item.downloadLabel}{' '}
      <IconDownload />
    </ResourceAction>
  )
}

const orgColors: Record<string, string> = {
  NIST: '#1f4f7a',
  Noumi: '#2b2357',
  Anthropic: '#b2593a',
  Microsoft: '#2f6fb8',
  OWASP: '#3c3c46',
  'Common Paper': '#2e7d5b',
  'Cloud Security Alliance': '#2a5d9a',
  'State of Maine': '#4a6b3a',
}
const publisherTones = ['#5c517f', '#41644c', '#85503b', '#4e637c', '#735071', '#78622e']
const orgColor = (name: string) =>
  orgColors[name] ||
  publisherTones[
    Array.from(name).reduce((sum, char) => sum + char.charCodeAt(0), 0) % publisherTones.length
  ]

export const Card = memo(function Card({
  item,
  priority = false,
  anchor = false,
}: {
  item: CardData
  priority?: boolean
  anchor?: boolean
}) {
  const href = pathFor(item.slug)
  const oldSlug = anchor && previousSlug.get(item.slug)
  return (
    <article
      className="fl-card"
      id={anchor ? 'item-' + item.slug : undefined}
      data-resource-slug={item.slug}
      data-scenario={item.stage}
    >
      <div className="fl-card-media" id={oldSlug ? 'item-' + oldSlug : undefined}>
        <BrowseLink href={href} tabIndex={-1} aria-hidden="true">
          <Cover item={item} priority={priority} />
          <span className="fl-sticker" title={fileFormat(item.format).name}>
            <FormatMark format={item.format} size={18} />
          </span>
        </BrowseLink>
        <span className="fl-sr">{fileFormat(item.format).name}</span>
        <div className="fl-quick" role="group" aria-label={'Get or share ' + item.title}>
          <PrimaryAction item={item} compact />
          <ShareResource item={item} targetPath={href} shareSource={item.shareSource} compact />
        </div>
      </div>
      <h3 className="fl-card-title">
        <BrowseLink href={href}>{item.title}</BrowseLink>
      </h3>
      <p className="fl-card-meta">
        <span
          className="fl-avatar"
          aria-hidden="true"
          style={{ '--org': orgColor(item.author) } as CSSProperties}
        >
          {item.author.charAt(0)}
        </span>
        <span>
          by <b>{item.author}</b>
        </span>
      </p>
    </article>
  )
})

export async function copyText(value: string) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value)
      return true
    }
  } catch {}
  const focus = document.activeElement
  const field = document.createElement('textarea')
  field.value = value
  field.setAttribute('readonly', '')
  Object.assign(field.style, {
    position: 'fixed',
    opacity: '0',
    inset: '0 auto auto 0',
    pointerEvents: 'none',
  })
  document.body.appendChild(field)
  try {
    field.select()
    return document.execCommand('copy')
  } catch {
    return false
  } finally {
    field.remove()
    if (focus instanceof HTMLElement) focus.focus()
  }
}

function PasteHint({ show }: { show: boolean }) {
  return (
    <span className="fl-paste" data-show={show ? 'true' : 'false'} aria-hidden="true">
      <i>Paste into</i>
      <b>Claude</b>
      <b>ChatGPT</b>
      <b>Gemini</b>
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

export function CopyResource({
  body,
  item,
  fallback,
  compact = false,
}: {
  body: string
  item: ResourceEventData
  fallback?: string
  compact?: boolean
}) {
  const [result, setResult] = useFlash()
  const ready = useHydrated()
  const { capture } = useOfficialAnalytics()
  return (
    <>
      <button
        className="fl-btn fl-btn-primary"
        type="button"
        disabled={!ready}
        data-resource-action="copy"
        data-copy-state={result}
        onClick={async () => {
          if (await copyText(body)) {
            setResult('copied')
            capture('free_resource_copy_completed', eventProps(item))
          } else setResult('failed')
        }}
      >
        {result === 'copied' ? <IconCheck /> : <IconCopy />}
        {result === 'copied' ? 'Copied' : compact ? 'Copy' : 'Copy prompt'}
      </button>
      {!compact && <PasteHint show={result === 'copied'} />}
      <span className="fl-sr" role="status">
        {result === 'copied' ? 'Prompt copied.' : ''}
      </span>
      {result === 'failed' && (
        <a className="fl-copy-fallback" href={fallback || '#fl-prompt'}>
          Open the prompt to copy it
        </a>
      )}
    </>
  )
}

function ManualCopyLink({ url, close }: { url: string; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const el = dialog.current!
    el.showModal()
    el.querySelector('input')?.select()
    return () => el.close()
  }, [])
  return createPortal(
    <dialog
      ref={dialog}
      aria-label="Copy link manually"
      className="fl-manual-copy"
      onCancel={(event) => {
        event.preventDefault()
        event.stopPropagation()
        close()
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') event.stopPropagation()
      }}
    >
      <form
        method="dialog"
        onSubmit={(event) => {
          event.preventDefault()
          close()
        }}
      >
        <label>
          Clipboard access is unavailable. Copy this link manually.
          <input
            type="text"
            readOnly
            value={url}
            onFocus={(event) => event.currentTarget.select()}
          />
        </label>
        <button type="submit">Done</button>
      </form>
    </dialog>,
    document.body,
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
  const [manual, setManual] = useState('')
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
          shareUrl.searchParams.set('src', shareSource ?? 'share_link')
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
            setManual(shareUrl.href)
            setResult('failed')
          }
        }}
      >
        {isCopied ? (
          <IconCheck size={hideIdleIcon ? 14 : undefined} />
        ) : !hideIdleIcon ? (
          <IconShare />
        ) : null}
        <span className={compact ? 'fl-quick-label' : undefined}>
          {result === 'failed'
            ? 'Retry copy'
            : isCopied
              ? (copiedLabel ?? (compact ? 'Copied' : 'Link copied'))
              : (label ?? 'Share')}
        </span>
      </button>
      {manual && <ManualCopyLink url={manual} close={() => setManual('')} />}
      <span className="fl-sr" role="status">
        {result === 'failed'
          ? 'Could not copy the link. Please retry.'
          : isCopied
            ? 'Link copied.'
            : ''}
      </span>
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
  kind?: Resource['kind']
  isThirdPartySkill?: boolean
  companion?: {
    label: string
    file: string
    format: string
    shareParam?: 'share_link'
    originalLabel?: string
  }
}) {
  const shareParam = companion?.shareParam ?? item.shareSource
  const exampleLabel = item.companionAction ?? companion?.label
  const notice = {
    title: item.title,
    kind: isThirdPartySkill ? ('skill' as const) : kind,
    shareSource: shareParam,
  }
  return (
    <div className="fl-actions" role="group" aria-label="Get or share this resource">
      {item.download ? (
        <ResourceAction
          item={item}
          action="download"
          placement="detail"
          href={assetFor(item.download)}
          notice={{ ...notice, example: companion }}
        >
          {companion?.originalLabel || item.downloadLabel} <IconDownload />
        </ResourceAction>
      ) : (
        <PrimaryAction item={item} />
      )}
      {companion && (
        <ResourceAction
          item={{ slug: item.slug, stage: item.stage, format: companion.format }}
          action="download"
          placement="companion"
          className="fl-btn fl-btn-secondary"
          notice={notice}
          href={assetFor(companion.file)}
        >
          {exampleLabel?.startsWith('Download ') ? (
            <span className="fl-download-label">
              <span className="fl-download-prefix">Download </span>
              <span>{exampleLabel.slice(9)}</span>
            </span>
          ) : (
            exampleLabel
          )}{' '}
          <IconDownload />
        </ResourceAction>
      )}
      <ShareResource
        item={item}
        targetPath={pathFor(item.slug)}
        shareSource={shareParam}
        placement="detail"
        copiedLabel="Copied"
      />
    </div>
  )
}

// The browser can scroll the focused link behind the sticky header or a
// download notice. Keep keyboard navigation in the visible part of the page.
function revealLibraryFocus(target: Element | null) {
  const main = target?.closest<HTMLElement>('main[data-free-library]')
  if (!target || !main || target.closest('dialog')) return
  const header = document.querySelector<HTMLElement>('.site-header')
  const top = Math.max(0, header?.getBoundingClientRect().bottom ?? 0) + 6
  let bottom = window.innerHeight - 8
  const box = target.getBoundingClientRect()
  for (const overlay of document.querySelectorAll<HTMLElement>(
    '.cookie-consent, .fl-share-nudge',
  )) {
    const rect = overlay.getBoundingClientRect()
    if (rect.right > box.left && rect.left < box.right) {
      // During the entrance animation the panel is still moving upwards.
      const wrap = overlay.closest<HTMLElement>('.fl-share-nudge-wrap')
      const rest = wrap
        ? window.innerHeight - parseFloat(getComputedStyle(wrap).bottom) - wrap.offsetHeight
        : rect.top
      bottom = Math.min(bottom, rest - 6)
    }
  }
  if (box.height > bottom - top) return
  // Keep the next file reachable when downloading a group of exercises on a phone.
  const next = target
    .closest('.fl-package-file')
    ?.parentElement?.nextElementSibling?.getBoundingClientRect()
  const end = next && next.bottom - box.top <= bottom - top ? next.bottom : box.bottom
  const delta = box.top < top ? box.top - top : end > bottom ? end - bottom : 0
  if (delta) window.scrollBy({ top: delta, behavior: 'instant' })
}

// One portal per library page. Cards and inline downloads must share the same
// host so a second download replaces the previous resource and its copy state.
export function DownloadFeedback({ children }: { children: ReactNode }) {
  const [notice, setNotice] = useState<DownloadNotice | null>(null)
  useEffect(() => {
    let frame = 0
    const reveal = () => {
      cancelAnimationFrame(frame)
      // Closing the reader restores the trigger before unmount. Keep its scroll position.
      if (document.querySelector('dialog.fl-reader')) return
      frame = requestAnimationFrame(() => {
        const target = document.activeElement
        if (target?.matches(':focus-visible')) revealLibraryFocus(target)
      })
    }
    document.addEventListener('focusin', reveal)
    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('focusin', reveal)
    }
  }, [])
  return (
    <DownloadContext.Provider value={setNotice}>
      {children}
      {notice && <ShareNotice key={notice.item.slug} notice={notice} onClose={setNotice} />}
    </DownloadContext.Provider>
  )
}

function ShareNotice({
  notice,
  onClose,
}: {
  notice: DownloadNotice
  onClose: (value: null) => void
}) {
  const { item, title, kind, example, shareSource: shareParam = 'share_link' } = notice
  const [leaving, setLeaving] = useState<DownloadNotice | null>(null)
  const panel = useRef<HTMLElement>(null)
  const nudgeLeaving = leaving === notice
  useLayoutEffect(() => {
    if (notice.trigger?.isConnected) revealLibraryFocus(notice.trigger)
  }, [notice])
  useEffect(() => {
    if (nudgeLeaving) {
      const finish = () => {
        // Do not steal focus if the visitor has already moved on.
        if (panel.current?.contains(document.activeElement) && notice.trigger?.isConnected) {
          notice.trigger.focus({ preventScroll: true })
        }
        onClose(null)
      }
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        finish()
        return
      }
      const timer = window.setTimeout(finish, 240)
      return () => window.clearTimeout(timer)
    }
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) setLeaving(notice)
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [notice, nudgeLeaving, onClose])
  const closeNudge = () => setLeaving(notice)
  const isChecklist = /checklist/i.test(title ?? item.slug)
  const nudgeTitle =
    kind === 'example'
      ? 'Share this case study'
      : kind === 'skill'
        ? 'Share this AI skill'
        : kind === 'guide'
          ? 'Share this guide'
          : isChecklist
            ? 'Share this checklist'
            : kind === 'template'
              ? 'Share this template'
              : 'Share this resource'
  return createPortal(
    <section
      ref={panel}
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
          {example ? (
            <p>
              <span>Send your team one link to both files. </span>
              <ResourceAction
                item={{ ...item, format: example.format }}
                action="download"
                placement="post_download"
                className="fl-share-nudge__link"
                href={assetFor(example.file)}
              >
                Download example
              </ResourceAction>
            </p>
          ) : (
            <p>
              <span>Send a colleague the link to preview and download the files.</span>
              <strong className="fl-share-short">Share this resource?</strong>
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
          />
        </div>
      </div>
    </section>,
    document.body,
  )
}

export function CopySkill(props: { item: ResourceEventData; href: string }) {
  return <SkillButton key={props.href} {...props} />
}

function SkillButton({ item, href }: { item: ResourceEventData; href: string }) {
  const [body, setBody] = useState('')
  const [copied, setCopied] = useState(false)
  const [failed, setFailed] = useState(false)
  const [attempt, retry] = useState(0)
  const { capture } = useOfficialAnalytics()
  useEffect(() => {
    let pending: AbortController | undefined
    let ready = false
    const load = async () => {
      if (ready || pending) return
      const controller = new AbortController()
      pending = controller
      const timeout = window.setTimeout(() => controller.abort(), 15000)
      try {
        const response = await fetch(href, { signal: controller.signal })
        if (!response.ok) throw new Error('Skill file unavailable')
        const text = await response.text()
        if (!text.trim()) throw new Error('Empty skill file')
        if (pending !== controller) return
        ready = true
        setBody(text)
        setFailed(false)
      } catch {
        if (pending === controller) setFailed(true)
      } finally {
        window.clearTimeout(timeout)
        if (pending === controller) pending = undefined
      }
    }
    const offline = () => {
      if (ready) return
      pending?.abort()
      pending = undefined
      setFailed(true)
    }
    void load()
    window.addEventListener('offline', offline)
    window.addEventListener('online', load)
    return () => {
      window.removeEventListener('offline', offline)
      window.removeEventListener('online', load)
      pending?.abort()
      pending = undefined
    }
  }, [href, attempt])
  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(false), 2300)
    return () => window.clearTimeout(timer)
  }, [copied])
  return (
    <>
      <button
        className="fl-btn fl-btn-secondary"
        type="button"
        data-resource-action="skill-copy"
        data-copy-state={copied ? 'copied' : 'idle'}
        disabled={!body && !failed}
        onClick={async () => {
          if (!body) {
            setFailed(false)
            retry((n) => n + 1)
            return
          }
          const success = await copyText(body)
          setCopied(success)
          setFailed(!success)
          if (success)
            capture('free_resource_copy_completed', {
              ...eventProps(item),
              asset_subtype: 'SKILL.md',
            })
        }}
      >
        {copied ? <IconCheck /> : <IconCopy />}
        {copied ? 'SKILL.md copied' : failed && !body ? 'Retry loading SKILL.md' : 'Copy SKILL.md'}
      </button>
      <PasteHint show={copied} />
      <span role="status" className="fl-sr">
        {copied ? 'Skill instructions copied.' : ''}
      </span>
      {failed && (
        <a className="fl-copy-fallback" href={href}>
          Open SKILL.md to copy it
        </a>
      )}
    </>
  )
}
