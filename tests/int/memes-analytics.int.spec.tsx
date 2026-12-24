import { cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { MemesLibraryClient } from '@/components/site/memes/MemesLibraryClient'
import {
  libraryAnalyticsContext,
  OfficialAnalyticsProvider,
} from '@/components/site/OfficialAnalyticsProvider'
import { MEME_ENTRIES } from '@/lib/site/memes-catalog'
import { MEME_CATEGORIES, MEMES_PATH, memeCategoryPath } from '@/lib/site/meme-categories'
import { normalizeOfficialPagePath, officialPageGroup } from '@/lib/site/analytics'

const { sdk, router } = vi.hoisted(() => ({
  sdk: { init: vi.fn(), capture: vi.fn(), get_distinct_id: () => 'test' },
  router: { push: vi.fn() },
}))
vi.mock('next/navigation', () => ({
  usePathname: () => location.pathname,
  useRouter: () => router,
}))
vi.mock('posthog-js', () => ({ default: sdk }))
vi.mock('@/lib/site/replay/recorder', () => ({ trackOfficialReplay: vi.fn() }))
vi.mock('@/lib/site/device-fingerprint', () => ({ readDeviceFingerprint: async () => '' }))

const layer: { event?: string }[] = []
const entries = MEME_ENTRIES.slice(0, 8)
const calls = (action: string) =>
  sdk.capture.mock.calls.filter(([, props]) => props.action === action)
const count = (action: string) => layer.filter((item) => item.event === action).length
function show(initialSlug?: string) {
  return render(
    <OfficialAnalyticsProvider>
      <div className="mm-page">
        <MemesLibraryClient
          entries={entries}
          role="all"
          total={entries.length}
          initialSlug={initialSlug}
          collectionTitle="Project Memes"
          collectionDescription="Project Memes"
        />
        <a
          data-library-link="free_templates"
          href={MEMES_PATH.slice(0, MEMES_PATH.lastIndexOf('/'))}
        >
          Templates
        </a>
      </div>
    </OfficialAnalyticsProvider>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  layer.length = 0
  localStorage.clear()
  sessionStorage.clear()
  window.history.replaceState(null, '', MEMES_PATH)
  vi.stubGlobal('dataLayer', layer)
  vi.stubGlobal('fetch', async () =>
    Response.json({
      apiHost: '/ingest',
      enabled: true,
      projectKey: 'phc_test',
      uiHost: 'https://us.posthog.com',
    }),
  )
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
  vi.stubGlobal('requestIdleCallback', vi.fn())
  vi.stubGlobal('scrollTo', vi.fn())
  vi.stubGlobal('scrollBy', vi.fn())
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  )
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(private callback: IntersectionObserverCallback) {}
      observe(target: Element) {
        this.callback(
          [{ target, isIntersecting: true, intersectionRatio: 1 } as IntersectionObserverEntry],
          this as unknown as IntersectionObserver,
        )
      }
      unobserve() {}
      disconnect() {}
    },
  )
  // jsdom does not fetch or decode these images. Complete preloads asynchronously.
  const NativeImage = window.Image
  const src = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src')!
  vi.stubGlobal('Image', function Image(width?: number, height?: number) {
    const image = new NativeImage(width, height)
    Object.defineProperty(image, 'decode', { value: async () => {} })
    Object.defineProperty(image, 'src', {
      get: () => src.get!.call(image),
      set: (url: string) => {
        src.set!.call(image, url)
        queueMicrotask(() => image.dispatchEvent(new Event('load')))
      },
    })
    return image
  })
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  window.history.replaceState(null, '', '/')
})

it('keeps exactly the five category paths, including cross-role, separate from Free Library', () => {
  expect(MEME_CATEGORIES).toHaveLength(6)
  for (const category of MEME_CATEGORIES) {
    const path = memeCategoryPath(category)
    expect(normalizeOfficialPagePath(path + '?q=hidden#hash')).toBe(path)
    expect(officialPageGroup(path)).toBe('resources')
    expect(libraryAnalyticsContext(path)).toMatchObject({
      content_cluster: 'memes',
      page_type: category.key === 'all' ? 'meme_library' : 'meme_category',
    })
  }
  expect(normalizeOfficialPagePath(MEMES_PATH + '/private')).toBe('/other')
  expect(libraryAnalyticsContext('/resources')?.content_cluster).toBe('free_library')
})

it('captures a deep link once and strips free text from SDK URLs without breaking attribution', async () => {
  const url = location.origin + MEMES_PATH + '?q=secret&meme=' + entries[0].slug + '&utm_source=x'
  window.history.replaceState({}, '', url)
  show(entries[0].slug)
  await waitFor(() => expect(calls('meme_deep_link_visit')).toHaveLength(1))
  expect(count('meme_deep_link_visit')).toBe(1)
  expect(calls('meme_open')).toHaveLength(0)
  const sanitize = sdk.init.mock.calls[0][1].sanitize_properties
  const data = sanitize({ $current_url: url, $session_entry_url: url, $prev_pageview_url: url })
  expect(JSON.stringify(data)).not.toContain('secret')
  expect(data.$current_url).toContain('utm_source=x')
  expect(data.page_type).toBe('meme_library')
})

it('uses official events once per interaction and counts only successful copies', async () => {
  const page = show()
  await waitFor(() => expect(sdk.init).toHaveBeenCalledTimes(1))
  const first = page.container.querySelector('.mm-print')!
  fireEvent.click(first)
  expect(calls('meme_open')).toHaveLength(1)
  fireEvent.click(page.getByRole('button', { name: 'Next meme' }))
  await waitFor(() => expect(calls('meme_switch')).toHaveLength(1))
  const original = Object.getOwnPropertyDescriptor(document, 'execCommand')
  try {
    Object.defineProperty(document, 'execCommand', { configurable: true, value: () => false })
    fireEvent.click(page.container.querySelector('[data-copy=link]')!)
    await waitFor(() =>
      expect(page.container.querySelector('.mm-copy-fallback')?.hasAttribute('hidden')).toBe(false),
    )
    expect(calls('meme_copy_link')).toHaveLength(0)
    Object.defineProperty(document, 'execCommand', { configurable: true, value: () => true })
    for (const kind of ['link', 'caption']) {
      fireEvent.click(page.container.querySelector('[data-copy=' + kind + ']')!)
      await waitFor(() => expect(calls('meme_copy_' + kind)).toHaveLength(1))
      expect(calls('meme_copy_' + kind)[0][0]).toBe('free_resource_copy_completed')
      expect(count('meme_copy_' + kind)).toBe(1)
    }
  } finally {
    if (original) Object.defineProperty(document, 'execCommand', original)
    else Reflect.deleteProperty(document, 'execCommand')
  }
  for (const [selector, action] of [
    ['.mm-download', 'meme_download_click'],
    ['[data-platform=x]', 'meme_share_x_click'],
    ['[data-platform=linkedin]', 'meme_share_linkedin_click'],
    ['[data-library-link]', 'meme_library_link_click'],
  ]) {
    const link = page.container.querySelector(selector)!
    link.addEventListener('click', (event) => event.preventDefault())
    fireEvent.click(link)
    expect(count(action)).toBe(1)
    expect(calls(action)).toHaveLength(1)
  }
  expect(calls('meme_download_click')[0]).toMatchObject([
    'free_resource_download_requested',
    {
      asset_id: entries[1].id,
      resource_id: entries[1].slug,
      meme_role: entries[1].role,
      meme_batch: entries[1].batch,
      meme_version: entries[1].version,
      source_path: MEMES_PATH,
    },
  ])
  expect(calls('meme_library_link_click')[0][1].target_path).toBe('/resources')
  expect(count('try_free_click')).toBe(0)
})

it('records only search counts, one shuffle and the selected destination', async () => {
  const page = show()
  await waitFor(() => expect(sdk.init).toHaveBeenCalledTimes(1))
  fireEvent.click(page.getByRole('button', { name: 'Shuffle memes' }))
  await waitFor(() => expect(calls('meme_shuffle')).toHaveLength(1))
  const box = page.getByRole('searchbox')
  fireEvent.input(box, { target: { value: 'sensitiv' } })
  fireEvent.input(box, { target: { value: 'sensitive_private_text' } })
  fireEvent.blur(box)
  expect(calls('meme_search')).toHaveLength(1)
  expect(calls('meme_search')[0][1].result_count).toBe(0)
  fireEvent.click(page.getByRole('link', { name: 'Bid & Proposal' }))
  expect(calls('meme_category')).toHaveLength(1)
  expect(calls('meme_category')[0][1].target_path).toBe(MEMES_PATH + '/bid-and-proposal')
  expect(JSON.stringify([layer, sdk.capture.mock.calls])).not.toContain('sensitiv')
})

it('deduplicates exposure across the thumbnail and the expanded meme', async () => {
  const page = show()
  await waitFor(() => expect(sdk.init).toHaveBeenCalledTimes(1))
  const card = page.container.querySelector('.mm-print')!
  fireEvent.load(card.querySelector('img')!)
  await waitFor(() => expect(calls('meme_view')).toHaveLength(1), { timeout: 2200 })
  fireEvent.click(card)
  await new Promise((resolve) => setTimeout(resolve, 1100))
  expect(calls('meme_view')).toHaveLength(1)
  expect(count('meme_view')).toBe(1)
  expect(calls('meme_view')[0][0]).toBe('free_resource_viewed')
})

it('credits a delayed copy to the original image when the viewer advances', async () => {
  const page = show()
  await waitFor(() => expect(sdk.init).toHaveBeenCalledTimes(1))
  const prior = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
  let finish!: () => void
  try {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: () =>
          new Promise<void>((resolve) => {
            finish = resolve
          }),
      },
    })
    fireEvent.click(page.container.querySelector('.mm-print')!)
    fireEvent.click(page.container.querySelector('[data-copy=caption]')!)
    fireEvent.click(page.getByRole('button', { name: 'Next meme' }))
    await waitFor(() => expect(calls('meme_switch')).toHaveLength(1))
    expect(count('meme_copy_caption')).toBe(0)
    finish()
    await waitFor(() => expect(calls('meme_copy_caption')).toHaveLength(1))
    expect(calls('meme_copy_caption')[0][1].asset_id).toBe(entries[0].id)
    expect(count('meme_copy_caption')).toBe(1)
    expect(page.container.querySelector('[data-copied]')).toBeNull()
  } finally {
    if (prior) Object.defineProperty(navigator, 'clipboard', prior)
    else Reflect.deleteProperty(navigator, 'clipboard')
  }
})

it('counts a cached first image after mounting the viewer, without a second load event', async () => {
  const page = show()
  await waitFor(() => expect(sdk.init).toHaveBeenCalledTimes(1))
  const first = page.container.querySelector('.mm-print')!
  const thumb = first.querySelector('img')!
  thumb.setAttribute('src', entries[0].variants[0].url)
  const width = vi.spyOn(HTMLImageElement.prototype, 'naturalWidth', 'get').mockReturnValue(360)
  const complete = vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockReturnValue(true)
  try {
    fireEvent.click(first)
    await waitFor(
      () =>
        expect(
          calls('meme_view').some(
            ([, props]) => props.asset_id === entries[0].id && props.placement === 'meme_viewer',
          ),
        ).toBe(true),
      { timeout: 2200 },
    )
  } finally {
    width.mockRestore()
    complete.mockRestore()
  }
})
