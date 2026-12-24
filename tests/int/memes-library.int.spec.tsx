import { cleanup, fireEvent, render, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { MemesLibraryClient } from '@/components/site/memes/MemesLibraryClient'
import {
  MEME_ENTRIES,
  MEMES_PATH,
  buildMemesSchema,
  type MemeRoleKey,
} from '@/lib/site/memes-catalog'

const { push } = vi.hoisted(() => ({ push: vi.fn() }))
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }))

const bidsPath = `${MEMES_PATH}/bid-and-proposal`
const title = 'Client Project Memes | Noumi.ai'
const description = 'Memes about client projects'

function renderGallery(role: MemeRoleKey = 'all', initialSlug?: string) {
  return render(
    <MemesLibraryClient
      entries={role === 'all' ? MEME_ENTRIES : MEME_ENTRIES.filter((item) => item.role === role)}
      role={role}
      total={MEME_ENTRIES.length}
      initialSlug={initialSlug}
      collectionTitle={title}
      collectionDescription={description}
    />,
  )
}

const scrollIntoView = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollIntoView')

beforeEach(() => {
  push.mockClear()
  window.history.replaceState(null, '', MEMES_PATH)
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: true })),
  )
  vi.stubGlobal('requestIdleCallback', vi.fn())
  vi.stubGlobal('scrollTo', vi.fn())
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(
        private callback: IntersectionObserverCallback,
        private options?: IntersectionObserverInit,
      ) {}

      observe(target: Element) {
        // Reveal thumbnails, but leave dwell-time impression tracking idle.
        if (!this.options?.threshold) {
          this.callback(
            [{ target, isIntersecting: true } as IntersectionObserverEntry],
            this as unknown as IntersectionObserver,
          )
        }
      }

      unobserve() {}
      disconnect() {}
    },
  )
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  )
  Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
    configurable: true,
    value: vi.fn(),
  })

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
  if (scrollIntoView) Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', scrollIntoView)
  else Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView')
  window.history.replaceState(null, '', '/')
})

it('keeps the original images, direct links and schema in the same reading order', () => {
  const page = renderGallery()
  const slugs = MEME_ENTRIES.map((entry) => entry.slug)
  expect(new Set(slugs).size).toEqual(slugs.length)
  const rows = buildMemesSchema({
    pathname: MEMES_PATH,
    entries: MEME_ENTRIES,
    heading: 'Client Project',
    title,
    description,
  })['@graph'].find((item) => item['@type'] === 'ItemList')!
  expect(rows.itemListElement).toMatchObject(
    slugs.map((slug) => ({ url: expect.stringContaining(`?meme=${slug}`) })),
  )
  const gallery = within(page.getByRole('region', { name: 'Meme gallery' }))
  const links = gallery.getAllByRole('link', { name: /^Open meme/ })
  expect(links).toHaveLength(slugs.length)
  links.forEach((link, index) => {
    const entry: (typeof MEME_ENTRIES)[number] & { variants?: { url: string }[] } =
      MEME_ENTRIES[index]
    const image = within(link).getByRole('img', { name: entry.alt })
    const sources = [entry.src, ...(entry.variants ?? []).map(({ url }) => url)]
    expect(sources).toContain(image.getAttribute('src'))
    expect(link.getAttribute('href')).toBe(entry.downloadSrc)
  })
})

it('links categories on initial render and carries search across desktop and mobile navigation', () => {
  const page = renderGallery()
  const bids = page.getByRole('link', { name: 'Bid & Proposal' })
  expect(bids.getAttribute('href')).toBe(bidsPath)
  expect(
    page.getByRole('link', { name: 'All ' + MEME_ENTRIES.length }).getAttribute('aria-current'),
  ).toBe('page')
  fireEvent.input(page.getByRole('searchbox'), { target: { value: 'RFP' } })
  fireEvent.click(bids)
  expect(push).toHaveBeenCalledWith(bidsPath + '?q=RFP', { scroll: false })
  fireEvent.change(page.getByRole('combobox', { name: 'Filter by role' }), {
    target: { value: 'pm' },
  })
  expect(push).toHaveBeenLastCalledWith(MEMES_PATH + '/project-management?q=RFP', { scroll: false })
})

it('opens an inline viewer and limits keyboard and button navigation to the selected role', async () => {
  window.history.replaceState(null, '', bidsPath)
  const page = renderGallery('bid')
  const bids = MEME_ENTRIES.filter((item) => item.role === 'bid')
  const gallery = within(page.getByRole('region', { name: 'Meme gallery' }))
  expect(gallery.getAllByRole('link', { name: /^Open meme/ })).toHaveLength(bids.length)
  fireEvent.input(page.getByRole('searchbox'), { target: { value: 'no-such-caption' } })
  expect(gallery.queryAllByRole('link', { name: /^Open meme/ })).toHaveLength(0)
  fireEvent.click(page.getByRole('button', { name: 'Clear search' }))
  fireEvent.click(gallery.getAllByRole('link', { name: /^Open meme/ })[0])
  const viewer = gallery.getByRole('region', { name: /^Meme viewer/ })
  expect(page.queryByRole('dialog')).toBeNull()
  expect(window.location.search).toBe(`?meme=${bids[0].slug}`)
  fireEvent.keyDown(viewer, { key: 'ArrowLeft' })
  await waitFor(() => expect(window.location.search).toBe(`?meme=${bids.at(-1)!.slug}`))
  fireEvent.keyDown(viewer, { key: 'ArrowRight' })
  await waitFor(() => expect(window.location.search).toBe(`?meme=${bids[0].slug}`))
  fireEvent.click(within(viewer).getByRole('button', { name: 'Next meme' }))
  await waitFor(() => expect(window.location.search).toBe(`?meme=${bids[1].slug}`))
  fireEvent.click(within(viewer).getByRole('button', { name: 'Previous meme' }))
  await waitFor(() => expect(window.location.search).toBe(`?meme=${bids[0].slug}`))
})

it('shares a clean individual URL, with the right copy, and preserves unrelated parameters on close', () => {
  const entry = MEME_ENTRIES.find((item) => item.slug === 'bid-manager-friday-tender')!
  const path = `${MEMES_PATH}?meme=${entry.slug}`
  window.history.replaceState(null, '', path + '&utm_source=sample#test')
  const page = renderGallery('all', entry.slug)
  const viewer = within(page.getByRole('region', { name: /^Meme viewer/ }))
  expect(viewer.getByRole('link', { name: 'Download PNG' }).getAttribute('href')).toBe(
    entry.downloadSrc,
  )
  for (const label of ['Share on LinkedIn', 'Share on X']) {
    const share = new URL(viewer.getByRole('link', { name: label }).getAttribute('href')!)
    expect(share.searchParams.get('url')).toBe(window.location.origin + path)
    if (label === 'Share on X') expect(share.searchParams.get('text')).toBe(entry.hook)
  }
  fireEvent.click(viewer.getByRole('button', { name: 'Close meme' }))
  expect(page.queryByRole('region', { name: /^Meme viewer/ })).toBeNull()
  expect(window.location.search + window.location.hash).toBe('?utm_source=sample#test')
})

it('shuffles three memes into the first row of the same filtered gallery', async () => {
  window.history.replaceState(null, '', bidsPath)
  const page = renderGallery('bid')
  const gallery = page.getByRole('region', { name: 'Meme gallery' })
  const dice = page.getByRole('button', { name: 'Shuffle memes' })
  const cardLinks = () => within(gallery).getAllByRole('link', { name: /^Open meme/ })
  const displayedDraw = () => Array.from(gallery.querySelectorAll('.mm-row-random a[data-slug]'))
  const originalLinks = cardLinks()
  fireEvent.click(dice)
  await waitFor(() => expect(displayedDraw()).toHaveLength(3))
  const firstDraw = displayedDraw()
  expect(cardLinks().slice(0, 3)).toEqual(firstDraw)
  expect(new Set(cardLinks())).toEqual(new Set(originalLinks))
  expect(page.queryByRole('region', { name: /^Meme viewer/ })).toBeNull()
  expect(page.queryByRole('dialog')).toBeNull()
  expect(window.location.search).toBe('')

  fireEvent.click(dice)
  await waitFor(() => {
    const secondDraw = displayedDraw()
    expect(secondDraw).toHaveLength(3)
    expect(secondDraw.every((link) => !firstDraw.includes(link))).toBe(true)
  })
  expect(new Set(cardLinks())).toEqual(new Set(originalLinks))
})

it('keeps the viewer open when copying replaces the clicked icon on HTTP', async () => {
  const item = MEME_ENTRIES[0]
  const page = renderGallery('all', item.slug)
  const original = Object.getOwnPropertyDescriptor(document, 'execCommand')
  try {
    Object.defineProperty(document, 'execCommand', { configurable: true, value: () => true })
    const copy = page.getByRole('button', { name: 'Copy link' })
    fireEvent.click(copy.querySelector('svg')!)
    await waitFor(() => expect(copy.dataset.copied).toBe('true'))
    expect(page.queryByRole('region', { name: /^Meme viewer/ })).not.toBeNull()
  } finally {
    if (original) Object.defineProperty(document, 'execCommand', original)
    else Reflect.deleteProperty(document, 'execCommand')
  }
})

it('keeps scrolled past cards above the new draw', async () => {
  const page = renderGallery()
  const gallery = page.getByRole('region', { name: 'Meme gallery' })
  const rows = [...gallery.querySelectorAll('.mm-row')]
  const before = rows.slice(0, 3).flatMap((row) => Array.from(row.querySelectorAll('a[data-slug]')))
  rows.forEach((row, index) =>
    vi
      .spyOn(row, 'getBoundingClientRect')
      .mockReturnValue(new DOMRect(0, (index - 3) * 300, 320, 300)),
  )
  fireEvent.click(page.getByRole('button', { name: 'Shuffle memes' }))
  await waitFor(() => expect(gallery.querySelectorAll('.mm-row-random a')).toHaveLength(3))
  expect([...gallery.querySelectorAll('a[data-slug]')].slice(0, before.length)).toEqual(before)
  expect(gallery.querySelectorAll('a[data-slug]')).toHaveLength(MEME_ENTRIES.length)
})

it('keeps the sidebar and viewer mounted when selecting another meme', async () => {
  const page = renderGallery()
  const gallery = page.container.querySelector('.mm-gallery')!
  Object.defineProperty(gallery, 'clientWidth', { configurable: true, value: 1224 })
  fireEvent.input(page.getByRole('searchbox'), { target: { value: 'no-such-caption' } })
  fireEvent.click(page.getByRole('button', { name: 'Clear search' }))
  const row = gallery.querySelector('.mm-row')!
  const [first, second] = Array.from(row.querySelectorAll('a[data-slug]'))
  fireEvent.click(first)
  const viewer = page.getByRole('region', { name: /^Meme viewer/ })
  fireEvent.click(page.getByRole('button', { name: 'Next meme' }))
  await waitFor(() =>
    expect(window.location.search).toBe('?meme=' + second.getAttribute('data-slug')),
  )
  expect(viewer.parentElement).toBe(row)
  expect(gallery.contains(first)).toBe(false)
  expect(second.getAttribute('data-viewing')).toBe('true')

  const third = gallery.querySelectorAll('a[data-slug]')[4]
  fireEvent.click(third)
  await waitFor(() =>
    expect(window.location.search).toBe('?meme=' + third.getAttribute('data-slug')),
  )
  expect(viewer.parentElement).toBe(row)
  expect(second.hasAttribute('data-viewing')).toBe(false)
  expect(third.getAttribute('data-viewing')).toBe('true')
})

it('keeps the viewer in the opening mobile row and restores its scroll and focus on close', async () => {
  vi.stubGlobal('scrollY', 336)
  const page = renderGallery()
  const gallery = page.container.querySelector('.mm-gallery')!
  const links = Array.from(gallery.querySelectorAll('a[data-slug]'))
  fireEvent.click(links[12])
  const viewer = page.getByRole('region', { name: /^Meme viewer/ })
  const openingRow = viewer.parentElement
  fireEvent.click(page.getByRole('button', { name: 'Next meme' }))
  await waitFor(() =>
    expect(window.location.search).toBe('?meme=' + links[13].getAttribute('data-slug')),
  )
  expect(viewer.parentElement).toBe(openingRow)
  expect(gallery.contains(links[12])).toBe(false)
  expect(links[13].getAttribute('data-viewing')).toBe('true')
  expect(gallery.querySelectorAll('a[data-slug]')).toHaveLength(MEME_ENTRIES.length - 1)
  fireEvent.click(page.getByRole('button', { name: 'Close meme' }))
  expect(gallery.contains(links[12])).toBe(true)
  expect(document.activeElement).toBe(links[12])
  expect(window.scrollTo).toHaveBeenLastCalledWith({ top: 336, behavior: 'instant' })
})

it('starts the scrolling rail at the clicked row and leaves earlier rows in place', () => {
  const page = renderGallery()
  const gallery = page.container.querySelector('.mm-gallery')!
  Object.defineProperty(gallery, 'clientWidth', { configurable: true, value: 1224 })
  fireEvent.input(page.getByRole('searchbox'), { target: { value: 'nothing-in-this-filter' } })
  fireEvent.click(page.getByRole('button', { name: 'Clear search' }))
  const rows = [...gallery.children]
  const links = Array.from(gallery.querySelectorAll('a[data-slug]'))
  const opening = rows[3].querySelectorAll('a')[1]
  const earlier = rows.slice(0, 3).flatMap((row) => [...row.querySelectorAll('a')])
  fireEvent.click(opening)
  const viewer = page.getByRole('region', { name: /^Meme viewer/ })
  expect(viewer.parentElement).toBe(rows[3])
  expect([...gallery.children].slice(0, 3)).toEqual(rows.slice(0, 3))
  const rail = rows[3].querySelector('.mm-side')!
  expect([...rail.querySelectorAll('a')]).toEqual(
    links.slice(earlier.length).filter((card) => card !== opening),
  )
  fireEvent.click(links.at(-1)!)
  expect(viewer.parentElement).toBe(rows[3])
  expect(links.at(-1)?.getAttribute('data-viewing')).toBe('true')
  fireEvent.click(earlier[0])
  expect(viewer.parentElement).toBe(rows[0])
  expect(window.history.state.noumiInlineMeme).toBe(earlier[0].dataset.slug)
  fireEvent.click(page.getByRole('button', { name: 'Close meme' }))
  expect([...gallery.querySelectorAll('a[data-slug]')]).toEqual(links)
})

it('moves the phone viewer to a newly tapped row after scrolling down', () => {
  const page = renderGallery()
  const gallery = page.container.querySelector('.mm-gallery')!
  const links = Array.from(gallery.querySelectorAll('a[data-slug]'))
  fireEvent.click(links[1])
  fireEvent.click(links[17])
  const viewer = page.getByRole('region', { name: /^Meme viewer/ })
  expect(gallery.children[17].contains(viewer)).toBe(true)
  expect(gallery.contains(links[1])).toBe(true)
  expect(gallery.contains(links[17])).toBe(false)
  fireEvent.click(page.getByRole('button', { name: 'Close meme' }))
  expect(document.activeElement).toBe(links[17])
})

it('keeps the approved 125 unique files and role membership with responsive preview sources', () => {
  expect(MEME_ENTRIES).toHaveLength(125)
  expect(new Set(MEME_ENTRIES.map((entry) => entry.id)).size).toBe(125)
  expect(new Set(MEME_ENTRIES.map((entry) => entry.downloadSrc)).size).toBe(125)
  expect(MEME_ENTRIES.slice(0, 25).every((entry) => entry.batch === 0)).toBe(true)
  expect(MEME_ENTRIES.find((entry) => entry.id === 'M035')).toMatchObject({
    slug: 'scoring-bid-shift',
    role: 'bid',
    version: 'v3-81ad71186d02',
  })
  for (const entry of MEME_ENTRIES.slice(25)) {
    expect(entry.downloadSrc).toBe('/assets/memes/' + entry.slug + '.png')
    expect(entry.variants.map((asset) => asset.width)).toEqual([360, 600, 900, entry.width])
    expect(entry.variants.at(-1)?.url).toBe(entry.src)
    expect(entry.hook.trim()).toBeTruthy()
    expect(entry.alt.trim()).toBeTruthy()
  }
  for (const [role, count] of Object.entries({
    presales: 36,
    bid: 32,
    ba: 26,
    pm: 21,
    'cross-role': 10,
  })) {
    expect(MEME_ENTRIES.filter((item) => item.role === role)).toHaveLength(count)
  }
})
