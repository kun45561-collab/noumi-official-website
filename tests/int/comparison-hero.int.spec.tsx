import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import CompareOverviewPage from '@/app/(frontend)/compare/page'
import { OFFICIAL_PRODUCT_AUTH_URL } from '@/lib/site/official-site'

vi.mock('server-only', () => ({}))

describe('Comparison overview', () => {
  const doc = new DOMParser().parseFromString(
    renderToStaticMarkup(<CompareOverviewPage />),
    'text/html',
  )
  it('serves the title, trial and shortcuts in the initial HTML', () => {
    expect(doc.querySelectorAll('h1')).toHaveLength(1)
    expect(doc.querySelector('h1')?.textContent).toBe('Compare AI for solution consultants.')
    expect(doc.querySelector('main header a')?.getAttribute('href')).toBe(OFFICIAL_PRODUCT_AUTH_URL)
    const links = Array.from(doc.querySelectorAll('nav[aria-label="Featured comparisons"] a'))
    const products = Array.from(doc.querySelectorAll('a.fit-point')).map((a) =>
      a.getAttribute('href'),
    )
    expect(links).toHaveLength(6)
    for (const link of links) expect(products).toContain(link.getAttribute('href'))
  })
  it('keeps one search, all original filters and the benchmark outside the hero', () => {
    expect(doc.querySelectorAll('[data-fit-search]')).toHaveLength(1)
    expect(doc.querySelectorAll('[data-fit-filter]')).toHaveLength(6)
    expect(doc.querySelectorAll('[data-fit-product]')).toHaveLength(18)
    expect(doc.querySelectorAll('.bv-benchmark')).toHaveLength(1)
    expect(doc.querySelector('.bv-benchmark')?.textContent).toContain('Other agents')
  })
})

it('counts the compared products once and keeps map and card filters consistent', async () => {
  const { bindMap } = await import('../../public/compare-pages/v3-map.js')
  const doc = new DOMParser().parseFromString(
    renderToStaticMarkup(<CompareOverviewPage />),
    'text/html',
  )
  const root = doc.querySelector('main')!
  const click = (sel: string) => root.querySelector<HTMLButtonElement>(sel)!.click()
  const count = (key: string) =>
    root.querySelector('[data-fit-filter="' + key + '"] .fl-chip-count')?.textContent
  const search = root.querySelector<HTMLInputElement>('[data-fit-search]')!
  const initial = Array.from(root.querySelectorAll('.fl-chip-count'), (n) => n.textContent)
  bindMap(root)
  expect(initial).toEqual(['17', '4', '4', '5', '2', '2'])
  expect(Array.from(root.querySelectorAll('.fl-chip-count'), (n) => n.textContent)).toEqual(initial)
  expect(root.querySelector('.fit-controls .fl-seg, [data-fit-view]')).toBeNull()
  expect(root.querySelector('.fit-chart-frame:not([hidden])')).toBeTruthy()
  expect(root.querySelector('.bv-section + .fit-directory:not([hidden])')).toBeTruthy()
  search.value = 'Noumi vs ChatGPT'
  search.dispatchEvent(new Event('input'))
  expect(count('all')).toBe('1')
  expect(count('general')).toBe('1')
  expect(root.querySelectorAll('[data-fit-card]:not([hidden])')).toHaveLength(1)
  click('[data-fit-filter=sales]')
  expect(root.querySelector('[data-fit-empty]:not([hidden])')).toBeTruthy()
  click('[data-fit-reset]')
  expect(count('all')).toBe('17')
  expect(root.querySelector('.fit-chart-frame:not([hidden])')).toBeTruthy()
  click('[data-fit-filter=response]')
  expect(root.querySelectorAll('[data-fit-product]:not([hidden])')).toHaveLength(6)
  expect(root.querySelector('.bv-section + .fit-directory:not([hidden])')).toBeTruthy()
  expect(root.querySelectorAll('[data-fit-card]:not([hidden])')).toHaveLength(5)
})
