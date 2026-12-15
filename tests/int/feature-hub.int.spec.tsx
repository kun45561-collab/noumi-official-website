import { getCanonicalRedirectPath } from '@/lib/site/url'
import { featureMenuChildren } from '@/lib/site/header-defaults'
import { expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import FeaturesPage from '@/app/(frontend)/features/page'
import { featureCards, featureQuestions } from '@/lib/site/feature-hub'
import {
  completeFeatureGraph,
  FEATURES_PAGE_JSON_LD,
  FEATURES_FAQ_JSON_LD,
} from '@/lib/site/json-ld'
import { OFFICIAL_PRODUCT_AUTH_URL } from '@/lib/site/official-site'

vi.mock('server-only', () => ({}))

function markup() {
  return new DOMParser().parseFromString(renderToStaticMarkup(<FeaturesPage />), 'text/html')
}

it('renders accessible feature links, a single heading and a direct trial CTA without JS', () => {
  const page = markup()
  expect(page.querySelectorAll('main h1')).toHaveLength(1)
  expect(page.querySelector('h1')?.textContent).toBe('Specialized AI agent built for serious work')
  expect(page.querySelectorAll<HTMLImageElement>('main img')).toHaveLength(3)
  for (const img of page.querySelectorAll<HTMLImageElement>('main img')) {
    expect(img.alt.trim().length).toBeGreaterThan(20)
    expect(Number(img.getAttribute('width'))).toBeGreaterThan(0)
  }
  expect(
    page.querySelector('[data-analytics-cta-id="features_hero_try_free"]')?.getAttribute('href'),
  ).toBe(OFFICIAL_PRODUCT_AUTH_URL)
  for (const card of featureCards) {
    expect(page.querySelector('a[href="' + card.href + '"]')?.getAttribute('aria-label')).toContain(
      card.label,
    )
  }
  const inputs = page.querySelectorAll('input[type="radio"]')
  expect(inputs).toHaveLength(3)
  for (const input of inputs)
    expect(page.querySelector('label[for="' + input.id + '"]')).toBeTruthy()
  expect(page.querySelectorAll('table tbody tr')).toHaveLength(4)
})

it('renders the same FAQ answers and order as the structured data', () => {
  const faq = markup().querySelectorAll('details')
  expect(faq).toHaveLength(featureQuestions.length)
  FEATURES_FAQ_JSON_LD.mainEntity.forEach((item, index) => {
    expect(faq[index].querySelector('summary')?.textContent).toBe(item.name)
    expect(faq[index].querySelector('p')?.textContent).toBe(item.acceptedAnswer.text)
  })
})

it('keeps managed schema overrides without adding duplicate types', () => {
  const enriched = completeFeatureGraph(FEATURES_PAGE_JSON_LD)
  expect(completeFeatureGraph(enriched)).toEqual(enriched)
  const custom = { '@type': 'FAQPage', name: 'Custom' }
  const doc = { '@graph': [custom, ...FEATURES_PAGE_JSON_LD['@graph']] }
  const result = completeFeatureGraph(doc) as typeof doc
  expect(result['@graph'][0]).toEqual(custom)
  expect(result['@graph'].map((node) => node['@type']).sort()).toEqual([
    'BreadcrumbList',
    'CollectionPage',
    'FAQPage',
    'ItemList',
    'Organization',
    'WebSite',
  ])
  expect(completeFeatureGraph(custom)).toEqual(custom)
})

const removed = ['specialist-level-expertise', 'full-project-fluency', 'signature-level-fluency']
it('redirects retired pages and original HTML aliases to live pages in one step', () => {
  removed.forEach((slug, i) => {
    for (const pathname of [
      '/features/' + slug,
      '/features/' + slug + '/',
      '/features/' + slug + '.html',
      '/' + slug + '.html',
    ]) {
      for (const method of ['GET', 'HEAD']) {
        expect(getCanonicalRedirectPath({ method, pathname })).toBe(featureCards[i].href)
        expect(getCanonicalRedirectPath({ method, pathname: featureCards[i].href })).toBeNull()
      }
      expect(getCanonicalRedirectPath({ method: 'POST', pathname })).toBeNull()
    }
  })
})
it('refreshes seeded lists while retaining custom schema and menu entries', () => {
  const seed = {
    '@type': 'ItemList',
    itemListElement: removed.map((slug) => ({ url: 'https://noumi.ai/features/' + slug })),
  }
  const other = { '@type': 'ItemList', name: 'Custom' }
  const result = completeFeatureGraph({ '@graph': [seed, other] }) as { '@graph': unknown[] }
  expect(result['@graph'][0]).toEqual(FEATURES_PAGE_JSON_LD['@graph'][2])
  expect(result['@graph'][1]).toEqual(other)
  const ordered = featureMenuChildren([
    { href: '/features/' + removed[0], label: 'Old' },
    { label: 'More', href: '/more' },
    { href: featureCards[1].href, label: 'Memory', id: 'cms-id' },
  ])
  expect(ordered.map((link) => link.href)).toEqual([
    ...featureCards.map((card) => card.href),
    '/security',
    '/more',
  ])
  expect(ordered[1].id).toBe('cms-id')
  expect(featureMenuChildren(ordered)).toEqual(ordered)
})
