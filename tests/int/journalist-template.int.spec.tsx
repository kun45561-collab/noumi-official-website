import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import FrontendTemplate from '@/app/(frontend)/template'

vi.mock('next/headers', () => ({
  headers: async () => new Headers({ 'x-noumi-pathname': '/use-cases/journalist' }),
}))
vi.mock('@/lib/site/managed-settings', () => ({
  getManagedJsonLd: async (_path: string, fallback: object) => fallback,
}))

it('defines the site referenced by the legacy journalist page without repeating its page and breadcrumbs', async () => {
  const markup = renderToStaticMarkup(await FrontendTemplate({ children: null }))
  const doc = new DOMParser().parseFromString(markup, 'text/html')
  const json = JSON.parse(doc.querySelector('script[type="application/ld+json"]')!.textContent!)
  expect(json['@graph'].map((n: Record<string, string>) => n['@type'])).toEqual([
    'WebSite',
    'Organization',
  ])
  expect(json['@graph'][0]['@id']).toMatch(/\/#website$/)
  expect(json['@graph'][0].publisher['@id']).toEqual(json['@graph'][1]['@id'])
})
