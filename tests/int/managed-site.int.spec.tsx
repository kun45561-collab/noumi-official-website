import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import { publicPath, resolveManagedRedirect, safeHref } from '@/lib/site/managed-routing'
import {
  OfficialHomeHeader,
  OfficialHomeFooter,
} from '@/components/site/official/OfficialHomeChrome'
import type { MenuSetting } from '@/payload-types'

vi.mock('server-only', () => ({}))
const find = vi.hoisted(() => vi.fn())
const findGlobal = vi.hoisted(() => vi.fn())
vi.mock('@/lib/site/payload-client', () => ({
  getSitePayloadClient: async () => ({ find, findGlobal }),
}))
import {
  createManagedMetadata,
  getMenuSettings,
  getManagedJsonLd,
} from '@/lib/site/managed-settings'

describe('managed public routing', () => {
  it('normalizes paths and rejects system routes, external URLs and encoded traversal', () => {
    expect(publicPath('about/')).toBe('/about')
    for (const path of [
      '//evil.test',
      'https://evil.test',
      '/admin',
      '/api/users',
      '/%61dmin',
      '/%2fexample.com',
      '/x/../admin',
      '/a?x=1',
      '/a\\b',
    ])
      expect(() => publicPath(path)).toThrow()
    expect(safeHref('javascript:alert(1)')).toBe(false)
    expect(safeHref('//evil.test')).toBe(false)
  })
  it('collapses chains while preserving the first status and rejects cycles', async () => {
    const rules = new Map([
      ['/old', { target: '/middle', type: '302' }],
      ['/middle', { target: '/new', type: '301' }],
    ])
    const lookup = async (path: string) => rules.get(path) ?? null
    expect(await resolveManagedRedirect('/old', lookup)).toEqual({ target: '/new', type: '302' })
    rules.set('/new', { target: '/old', type: '301' })
    expect(await resolveManagedRedirect('/old', lookup)).toBeNull()
    expect(await resolveManagedRedirect('/missing', lookup)).toBeNull()
  })
})

describe('published metadata and menus', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })
  it('keeps existing metadata when no override exists and queries published documents', async () => {
    find.mockResolvedValue({ docs: [] })
    const result = await createManagedMetadata({
      pathname: '/about',
      title: 'Original',
      description: 'Original description',
    })
    expect(result.title).toBe('Original')
    expect(find.mock.calls[0][0]).toMatchObject({
      overrideAccess: false,
      draft: false,
      where: { and: [{ path: { equals: '/about' } }, { _status: { equals: 'published' } }] },
    })
  })
  it.each([
    'Noumi | Trustworthy AI for Presales & Solution Consultants',
    'Noumi.ai | Trustworthy AI for Presales & Solution Consultants',
    'Noumi.ai | Specialized AI for Expert Work & Project Delivery',
  ])('updates the original homepage metadata %s without replacing custom fields', async (old) => {
    const title = 'Noumi.ai | Specialized AI for Professional Work'
    const description =
      'Noumi brings expert execution and guidance to your work. Analyze requirements, verify information, and deliver professional proposals, quotes and more.'
    const oldSummary =
      'Turn complex RFPs, meeting notes and product documents into compliance matrices, technical proposals and presentations with Noumi for presales teams.'
    const options = { pathname: '/', title, description }
    find.mockResolvedValue({
      docs: [{ title: old, description: oldSummary, ogTitle: old, ogDescription: oldSummary }],
    })
    expect(await createManagedMetadata(options)).toMatchObject({
      title,
      description,
      openGraph: { title, description },
      twitter: { title, description },
    })
    find.mockResolvedValue({
      docs: [{ title: 'Homepage', description: 'New summary', ogTitle: 'Share', ogDescription: oldSummary }],
    })
    expect(await createManagedMetadata(options)).toMatchObject({
      title: 'Homepage',
      description: 'New summary',
      openGraph: { title: 'Share', description: 'New summary' },
      twitter: { title: 'Share', description: 'New summary' },
    })
  })
  it('overrides SEO, OG, robots and canonical without changing page content', async () => {
    find.mockResolvedValue({
      docs: [
        {
          title: 'SEO title',
          ogTitle: 'Share title',
          noIndex: true,
          canonical: 'https://noumi.ai/preferred',
          keywords: 'one, two',
        },
      ],
    })
    const result = await createManagedMetadata({
      pathname: '/about',
      title: 'Original',
      description: 'Description',
    })
    expect(result).toMatchObject({
      title: 'SEO title',
      openGraph: { title: 'Share title' },
      alternates: { canonical: 'https://noumi.ai/preferred' },
      keywords: ['one', 'two'],
      robots: { index: false, follow: true },
    })
  })
  it('uses published JSON-LD overrides and external OG image URLs', async () => {
    const jsonLd = { '@context': 'https://schema.org', '@type': 'WebPage', name: 'Configured page' }
    find.mockResolvedValue({ docs: [{ jsonLd, ogImageUrl: 'https://example.com/share.png' }] })
    expect(await getManagedJsonLd('/pricing', { name: 'Default' })).toEqual(jsonLd)
    const metadata = await createManagedMetadata({
      pathname: '/pricing',
      title: 'Pricing',
      description: 'Plans',
    })
    expect(metadata.openGraph).toMatchObject({ images: [{ url: 'https://example.com/share.png' }] })
    find.mockResolvedValue({ docs: [] })
    expect(await getManagedJsonLd('/about', { name: 'Default' })).toEqual({ name: 'Default' })
  })
  it('replaces a superseded CMS share image without overriding a new image', async () => {
    const supersededImage = '/api/media/file/Noumi-OG-UseCases-1200x630.png'
    const options = {
      pathname: '/use-cases',
      title: 'Noumi.ai | Presales Use Cases',
      description: 'Presales deliverables',
      image: '/assets/social/og-use-cases-v2.png',
      supersededImage,
    }
    find.mockResolvedValue({ docs: [{ image: { url: supersededImage } }] })
    const replaced = await createManagedMetadata(options)
    const versionedImage = expect.stringContaining('/assets/social/og-use-cases-v2.png')
    expect(replaced.openGraph).toMatchObject({ images: [{ url: versionedImage }] })
    expect(replaced.twitter).toMatchObject({
      card: 'summary_large_image',
      images: [versionedImage],
    })

    const newImage = 'https://example.com/new-preview.png'
    find.mockResolvedValue({ docs: [{ image: { url: supersededImage }, ogImageUrl: newImage }] })
    const overridden = await createManagedMetadata(options)
    expect(overridden.openGraph).toMatchObject({ images: [{ url: newImage }] })
  })
  it('does not activate draft or disabled navigation', async () => {
    findGlobal.mockResolvedValue({ enabled: true, _status: 'draft' })
    expect(await getMenuSettings()).toBeNull()
    findGlobal.mockResolvedValue({ enabled: false, _status: 'published' })
    expect(await getMenuSettings()).toBeNull()
  })
  it('renders configured links in desktop/mobile menus, hides disabled links and supports an empty footer', () => {
    const menu: MenuSetting = {
      id: 1,
      enabled: true,
      header: [
        { label: 'Custom', href: '/custom' },
        { label: 'Hidden', href: '/hidden', hidden: true },
      ],
      footer: [],
      copyright: 'Custom copyright',
    }
    const { unmount } = render(
      <>
        <OfficialHomeHeader menu={menu} />
        <OfficialHomeFooter menu={menu} />
      </>,
    )
    expect(screen.getAllByRole('link', { name: 'Custom' })).toHaveLength(2)
    expect(screen.queryByRole('link', { name: 'Hidden' })).toBeNull()
    expect(screen.queryByRole('heading', { name: 'Product' })).toBeNull()
    expect(screen.queryByRole('heading', { name: 'Compare' })).toBeNull()
    expect(screen.queryByText('Resources')).toBeNull()
    expect(screen.getByText('Custom copyright')).toBeTruthy()
    unmount()
  })

  it('uses the published labels and order for Compare links in the header and footer', () => {
    const links = [
      { label: 'Blog', href: '/blog' },
      { label: 'All comparisons', href: '/compare' },
      { label: 'ChatGPT comparison', href: '/compare/noumi-vs-chatgpt' },
      { label: 'Hidden resource', href: '/hidden', hidden: true },
    ]
    const menu: MenuSetting = {
      id: 1,
      enabled: true,
      header: [{ label: 'Resources', href: '/blog', children: links }],
      footer: [
        { title: 'Compare', links: links.slice(1) },
        { title: 'Hidden column', hidden: true, links: [links[0]] },
      ],
    }
    const { container, unmount } = render(
      <>
        <OfficialHomeHeader menu={menu} pathname="/compare/noumi-vs-chatgpt" />
        <OfficialHomeFooter menu={menu} />
      </>,
    )
    const expectedComparisons = ['All comparisons', 'ChatGPT comparison']
    for (const nav of ['.site-nav', '.mobile-nav']) {
      const children = container.querySelector(`${nav} .managed-nav-children`)!
      expect(Array.from(children.querySelectorAll('a'), (link) => link.textContent)).toEqual(['Blog', "What's New", ...expectedComparisons])
      expect(children.querySelector('a[aria-current="page"]')?.textContent).toBe('ChatGPT comparison')
      expect(children.querySelectorAll('a[aria-current]')).toHaveLength(1)
    }
    const compare = screen.getByRole('heading', { name: 'Compare' }).parentElement!
    expect(Array.from(compare.querySelectorAll('a'), (link) => link.textContent)).toEqual(expectedComparisons)
    expect(screen.queryByText('Hidden column')).toBeNull()
    unmount()
  })
})

it('keeps the Use Cases link, arrow and submenu in one desktop hover area', () => {
  const { container, unmount } = render(<OfficialHomeHeader />)
  const wrapper = container.querySelector('.site-nav .use-cases-nav')!
  const label = wrapper.querySelector(':scope > a')!
  const group = wrapper.querySelector('details')!
  const arrow = group.querySelector('summary')!
  const child = group.querySelector('.managed-nav-children a')!
  const move = (from: Element | null, to: Element | null, pointerType = 'mouse') => {
    const event = new MouseEvent(from ? 'pointerout' : 'pointerover', {
      bubbles: true,
      relatedTarget: from ? to : null,
    })
    Object.defineProperty(event, 'pointerType', { value: pointerType })
    fireEvent((from ?? to)!, event)
  }
  expect(label.getAttribute('href')).toBe('/use-cases-library')
  move(null, label, 'touch')
  expect(group.open).toBe(false)
  move(null, label)
  expect(group.open).toBe(true)
  move(label, arrow)
  move(arrow, child)
  expect(group.open).toBe(true)
  move(child, null)
  expect(group.open).toBe(false)
  move(null, arrow)
  expect(group.open).toBe(true)
  move(arrow, label)
  expect(group.open).toBe(true)
  move(label, null)
  expect(group.open).toBe(false)
  const mobile = container.querySelector('.mobile-nav .use-cases-nav')!
  move(null, mobile.querySelector('a')!)
  expect(mobile.querySelector('details')!.open).toBe(false)
  unmount()
})

it('opens desktop submenus on mouse hover while leaving touch menus click-driven', () => {
  const menu = {
    enabled: true,
    header: [
      {
        label: 'Features',
        href: '/features',
        children: [{ label: 'Security', href: '/security' }],
      },
    ],
  } as MenuSetting
  const { container, unmount } = render(<OfficialHomeHeader menu={menu} />)
  const desktop = container.querySelector<HTMLDetailsElement>('.site-nav details')!
  const mobile = container.querySelector<HTMLDetailsElement>('.mobile-nav details')!
  const pointer = (target: Element, type: string, pointerType: string) => {
    const event = new Event(type, { bubbles: true })
    Object.defineProperty(event, 'pointerType', { value: pointerType })
    fireEvent(target, event)
  }
  for (const group of [desktop, mobile]) {
    expect(group.parentElement?.querySelector(':scope > a')?.getAttribute('href')).toBe('/features')
    expect(group.querySelector('summary')?.getAttribute('aria-label')).toBe('Features menu')
    expect(Array.from(group.querySelectorAll('a'), link => link.getAttribute('href'))).toEqual([
      '/features/autonomous-execution',
      '/features/persistent-memory',
      '/features/self-evolving-skills',
      '/security',
    ])
  }
  pointer(desktop, 'pointerover', 'mouse')
  expect(desktop.open).toBe(true)
  fireEvent.click(desktop.querySelector('summary')!, { detail: 1 })
  expect(desktop.open).toBe(true)
  pointer(desktop, 'pointerout', 'mouse')
  expect(desktop.open).toBe(false)
  pointer(desktop, 'pointerover', 'touch')
  expect(desktop.open).toBe(false)
  pointer(mobile, 'pointerover', 'mouse')
  expect(mobile.open).toBe(false)
  pointer(desktop, 'pointerover', 'mouse')
  fireEvent.keyDown(desktop, { key: 'Escape' })
  expect(desktop.open).toBe(false)
  pointer(desktop, 'pointerover', 'mouse')
  fireEvent.click(desktop.querySelector('a[href="/security"]')!)
  expect(desktop.open).toBe(false)
  unmount()
})

it('keeps English selected when unavailable footer languages are clicked', () => {
  const { unmount } = render(<OfficialHomeFooter />)
  fireEvent.click(screen.getByRole('button', { name: 'Language: English' }))
  expect(screen.getAllByRole('option')).toHaveLength(20)
  const chinese = screen.getByRole('option', { name: '简体中文' })
  expect(chinese.getAttribute('aria-disabled')).toBe('true')
  fireEvent.click(chinese)
  expect(
    screen.getByRole('button', { name: 'Language: English' }).getAttribute('aria-expanded'),
  ).toBe('true')
  expect(screen.getByRole('option', { name: 'English' }).getAttribute('aria-selected')).toBe('true')
  fireEvent.keyDown(chinese, { key: 'Escape' })
  expect(screen.queryByRole('listbox')).toBeNull()
  unmount()
})
it('copies the Company email and reports success only after clipboard confirmation', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
  const { unmount, container } = render(<OfficialHomeFooter />)
  expect(container.querySelector('.footer-free-cta')).toBeNull()
  expect(screen.getByRole('link', { name: 'YouTube' }).getAttribute('href')).toContain('@Noumi-AI')
  // The address stays a real link so it works without JavaScript.
  expect(screen.getByRole('link', { name: 'Contact us' }).getAttribute('href')).toBe(
    'mailto:official@noumi.ai',
  )
  fireEvent.click(screen.getByRole('button', { name: 'Copy official@noumi.ai' }))
  await waitFor(() =>
    expect(screen.getByRole('status').textContent).toBe('Copied: official@noumi.ai'),
  )
  expect(writeText).toHaveBeenCalledWith('official@noumi.ai')
  unmount()
})
it('copies the email on internal HTTP using the clipboard fallback', async () => {
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined })
  const execCommand = vi.fn().mockReturnValue(true)
  Object.defineProperty(document, 'execCommand', { configurable: true, value: execCommand })
  const { unmount } = render(<OfficialHomeFooter />)
  fireEvent.click(screen.getByRole('button', { name: 'Copy official@noumi.ai' }))
  await waitFor(() =>
    expect(screen.getByRole('status').textContent).toBe('Copied: official@noumi.ai'),
  )
  expect(execCommand).toHaveBeenCalledWith('copy')
  expect(document.querySelector('textarea')).toBeNull()
  unmount()
})

it('keeps the email selectable by the icon when both clipboard methods fail', async () => {
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined })
  Object.defineProperty(document, 'execCommand', { configurable: true, value: () => false })
  const { unmount } = render(<OfficialHomeFooter />)
  const button = screen.getByRole('button', { name: 'Copy official@noumi.ai' })
  fireEvent.click(button)
  const manual = await screen.findByRole('status')
  expect(manual.textContent).toBe('official@noumi.ai')
  expect(manual.getAttribute('data-copy-state')).toBe('manual')
  expect(manual.parentElement).toBe(button.parentElement)
  fireEvent.keyDown(button, { key: 'Escape' })
  expect(screen.queryByRole('status')).toBeNull()
  unmount()
})

it('anchors copy feedback to the icon and dismisses it after four seconds', async () => {
  vi.useFakeTimers()
  const writeText = vi.fn().mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
  const { unmount, container } = render(<OfficialHomeFooter />)
  try {
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Copy official@noumi.ai' }))
    })
    const toast = screen.getByRole('status')
    const button = container.querySelector('.footer-contact__button')!
    expect(button.querySelector('svg')).toBeTruthy()
    expect(button.textContent).toBe('')
    expect(toast.parentElement).toBe(button.parentElement)
    expect(toast.textContent).toBe('Copied: official@noumi.ai')
    expect(toast.querySelector('.visually-hidden')).toBeNull()
    act(() => {
      vi.advanceTimersByTime(3999)
    })
    expect(screen.getByRole('status')).toBeTruthy()
    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(screen.queryByRole('status')).toBeNull()
  } finally {
    unmount()
    vi.useRealTimers()
  }
})

it('shortens the reviewed blog title without replacing future editorial titles', async () => {
 find.mockResolvedValue({docs:[]})
 const pathname='/blog/technical-proposal-format'
 const description='A guide to proposal structure.'
 const metadata=await createManagedMetadata({pathname,description,title:'Technical Proposal Format: Structure, Template, Examples'})
 expect(metadata.title).toEqual('Technical Proposal Format and Template | Noumi')
 const custom=await createManagedMetadata({pathname,description,title:'New proposal guide by Noumi'})
 expect(custom.title).toEqual('New proposal guide by Noumi')
})
