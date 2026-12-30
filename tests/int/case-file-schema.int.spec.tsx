import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import FrontendTemplate from '@/app/(frontend)/template'
import { OFFICIAL_SITE_URL } from '@/lib/site/official-site'
import pages from '@/lib/site/prototype/pages.json'
import { deliverablePaths, getCaseDeliverables } from '@/lib/site/usecase-deliverables'

const state = vi.hoisted(() => ({ path: '', override: null as object | null }))
vi.mock('next/headers', () => ({
  headers: async () => new Headers({ 'x-noumi-pathname': state.path }),
}))
vi.mock('@/lib/site/managed-settings', () => ({
  getManagedJsonLd: async () => state.override,
}))

async function graph(path: string, override: object | null = null) {
  state.path = path
  state.override = override
  const html = renderToStaticMarkup(await FrontendTemplate({ children: null }))
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const scripts = doc.querySelectorAll('script[type="application/ld+json"]')
  expect(scripts).toHaveLength(1)
  return JSON.parse(scripts[0].textContent!)
}

it.each(deliverablePaths)('lists the visible deliverables for %s', async (path) => {
  const example = getCaseDeliverables(path.split('/').pop()!)!
  const page = (await graph(path))['@graph'][0]
  expect(page['@type']).toBe('CollectionPage')
  expect(page.url).toBe(OFFICIAL_SITE_URL + path)
  expect(page.mainEntity.itemListElement).toEqual(
    example.files.map((file, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: file.title,
      url: OFFICIAL_SITE_URL + (file.read ?? file.download),
    })),
  )
})

it('uses one primary heading and a WebPage for the static Business Analyst case', async () => {
  const path = '/use-cases/business-analyst'
  const doc = new DOMParser().parseFromString(pages[path].html, 'text/html')
  expect(doc.querySelectorAll('h1')).toHaveLength(1)
  expect((await graph(path))['@graph'][0]).toMatchObject({
    '@type': 'WebPage',
    url: OFFICIAL_SITE_URL + path,
  })
})

it('preserves the CMS schema instead of adding a duplicate', async () => {
  const custom = { '@type': 'WebPage', name: 'Custom' }
  expect(await graph(deliverablePaths[0], custom)).toEqual(custom)
})
