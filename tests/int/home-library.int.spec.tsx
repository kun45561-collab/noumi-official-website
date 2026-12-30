import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { existsSync } from 'node:fs'
import { afterEach, expect, it, vi } from 'vitest'
import {
  CustomerReviews,
  previewPalette,
  TemplateWall,
} from '@/components/site/official/home-library/HomeLibrary'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

it('only previews other palettes in test environments', async () => {
  vi.stubEnv('NEXT_PUBLIC_APP_ENV', 'local')
  const check = (palette: string | string[]) => previewPalette(Promise.resolve({ palette }))
  expect(await check('grove')).toBe('grove')
  expect(await check('linen')).toBe('linen')
  expect(await check('iris')).toBe('iris')
  expect(await check('unknown')).toBe('linen')
  expect(await check(['grove', 'linen'])).toBe('linen')
  vi.stubEnv('NEXT_PUBLIC_APP_ENV', 'production')
  expect(await check('grove')).toBe('linen')
})

it('pairs each library entry with its actual preview across all formats', () => {
  render(<TemplateWall palette="iris" />)
  const links = screen.getAllByRole('link')
  expect(links[0].getAttribute('href')).toBe('/resources')
  const wall = document.getElementById('templates')!
  expect(wall.querySelector('h2')!.textContent).toBe(
    'Start with a template. See a finished example.',
  )
  const entries = links.slice(1)
  const stacks = [...new Set(entries.map((entry) => entry.parentElement!))]
  expect(stacks.map((stack) => stack.childElementCount)).toEqual([3, 2, 3, 3, 3, 2, 3, 3])
  expect(entries).toHaveLength(22)
  expect(new Set(entries.map((link) => link.getAttribute('href'))).size).toBe(entries.length)
  for (const link of entries) {
    const slug = link.getAttribute('href')!.split('/').pop()
    expect(link.dataset.title).toBe(link.getAttribute('aria-label')!.split(' (')[0])
    expect(link.dataset.title).not.toContain('Visio')
    const image = link.querySelector('img')!
    const src = image.getAttribute('src')
    expect(image.getAttribute('loading')).toBe('lazy')
    expect(image.style.width).toBe('')
    const file = stacks.indexOf(link.parentElement!) % 2 ? '/page-1.webp' : '/cover.webp'
    if (slug === 'software-implementation-kickoff-roadmap-deck') {
      expect(src).toBe('/assets/home/headlands/kickoff-roadmap.webp')
      expect(image.srcset).toContain('/assets/home/preview-sizes/kickoff-800.webp 800w')
      expect(existsSync('public/assets/home/preview-sizes/kickoff-800.webp')).toBe(true)
    } else {
      const directory = '/assets/free-library/' + slug
      expect(src).toBe(directory + file)
      expect(image.sizes).toContain('max-width')
      const candidates = image.srcset.split(', ')
      expect(candidates.length).toBeGreaterThan(1)
      for (const candidate of candidates) {
        const [path, width] = candidate.split(' ')
        expect(path.startsWith(directory + '/')).toBe(true)
        expect(width).toMatch(/^\d+w$/)
        expect(existsSync('public' + path), path).toBe(true)
      }
    }
    expect(existsSync('public' + src)).toBe(true)
  }
  expect(
    new Set(
      entries
        .map((link) => link.getAttribute('aria-label')!.match(/\(([^)]+)\)$/)?.[1])
        .filter(Boolean),
    ),
  ).toEqual(new Set(['DOCX', 'PDF', 'PPTX', 'XLSX', 'HTML', 'Draw.io', 'PNG', 'Slidev']))
  expect(screen.getByRole('link', { name: 'Kubernetes architecture' }).getAttribute('href')).toBe(
    '/resources/kubernetes-architecture-icons-and-visio-stencil',
  )
})

it('links the highest-rated reviews first and keeps their original G2 scores', () => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  )
  render(<CustomerReviews palette="iris" />)
  const cards = within(screen.getByRole('region', { name: 'G2 reviews' })).getAllByRole('link')
  const hub = 'https://www.g2.com/products/noumi-ai/reviews'
  const originals = [
    ['14325100', 5, 'Yijing Z.', true],
    ['14305123', 5, 'Solution consultant', false],
    ['14368676', 4.5, 'Key account manager', false],
    ['14340724', 3.5, 'Su X.', true],
  ] as const
  expect(cards).toHaveLength(originals.length)
  originals.forEach(([id, rating, reviewer, quoted], index) => {
    const card = cards[index]
    expect(card.getAttribute('href')).toBe(hub + '/noumi-ai-review-' + id)
    expect(card.textContent).toContain(reviewer)
    expect(within(card).getByRole('img').getAttribute('aria-label')).toBe(
      rating + ' out of 5 stars',
    )
    expect(within(card).getByRole('heading').textContent!.startsWith('“')).toBe(quoted)
    expect(within(card).getByText('Read on G2')).toBeTruthy()
  })
  const summary = screen.getByText('4.5 on G2').closest('a')!
  expect(summary.getAttribute('href')).toBe(hub)
  expect(summary.parentElement).toBe(screen.getByRole('heading', { level: 2 }).parentElement)
  for (const link of [summary, ...cards]) {
    expect(link.getAttribute('target')).toBe('_blank')
    expect(link.getAttribute('rel')).toContain('noopener')
  }
})

it('loops the four original reviews in either direction without disabling either arrow', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
  render(<CustomerReviews palette="linen" />)
  const rail = screen.getByRole('region', { name: 'G2 reviews' })
  const right = screen.getByRole('button', { name: 'Next review' })
  const left = screen.getByRole('button', { name: 'Previous review' })
  for (const step of [-1, 1, 1, -1]) {
    for (let i = 0; i < 9; i++) {
      const index = Number(rail.dataset.first)
      fireEvent.click(step === 1 ? right : left)
      const next = (index + step + 4) % 4
      expect(rail.dataset.first).toBe(String(next))
      expect(rail.children).toHaveLength(4)
      expect((rail.children[next] as HTMLElement).style.order).toBe('0')
      expect(left.hasAttribute('disabled') || right.hasAttribute('disabled')).toBe(false)
    }
  }
})
