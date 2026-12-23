import { expect, it } from 'vitest'
import { parseUpdateExtras } from '@/lib/site/update-extras'
import { productionURL, updateGraph, serializeUpdateGraph } from '@/lib/site/update-graph'
const item = {
  title: 'Demo </script>',
  slug: 'demo',
  lead: 'Read this.',
  releaseDate: '2026-12-22T12:34:56Z',
  updatedAt: '2026-12-23T00:00:00Z',
}
const faq = {
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'What changed?',
      acceptedAnswer: { '@type': 'Answer', text: 'Toolbar' },
    },
  ],
}
const video = {
  '@type': 'VideoObject',
  name: 'Overview',
  description: 'Product walkthrough',
  thumbnailUrl: 'https://noumi.ai/demo.png',
  uploadDate: '2026-12-23',
  contentUrl: 'https://noumi.ai/demo.mp4',
}
it('uses saved fields and target URLs without executing markup', () => {
  const data = updateGraph(item, [], productionURL)
  const raw = serializeUpdateGraph(data)
  expect(raw).not.toContain('</script>')
  expect(raw).not.toContain('localhost')
  expect(data['@graph'].map((x) => x['@type'])).toEqual([
    'Organization',
    'WebSite',
    'Article',
    'BreadcrumbList',
  ])
  expect(data['@graph'][2]).toMatchObject({
    datePublished: '2026-12-22',
    headline: item.title,
    dateModified: item.updatedAt,
    description: item.lead,
    url: 'https://noumi.ai/blog/whats-new/demo',
  })
  expect(JSON.parse(raw)).toEqual(JSON.parse(serializeUpdateGraph(data, 2)))
})
it('keeps a separate list graph', () => {
  const data = updateGraph(undefined, [item], productionURL)
  expect(data['@graph'][2]).toMatchObject({
    '@type': 'CollectionPage',
    mainEntity: { numberOfItems: 1, '@type': 'ItemList' },
  })
})
it('combines object, array and @graph inputs and leaves core nodes intact', () => {
  for (const x of [
    faq,
    [faq, video],
    { '@context': 'https://schema.org', '@graph': [faq, video] },
  ]) {
    const data = updateGraph({ ...item, schemaExtras: JSON.stringify(x) }, [], productionURL)
    expect(data['@graph'].slice(4)).toEqual(x === faq ? [faq] : [faq, video])
  }
  expect(parseUpdateExtras('   ')).toEqual({ nodes: [] })
})
it.each([
  '{',
  '[]',
  'null',
  '<script></script>',
  ...[
    { '@type': 'Article' },
    [faq, faq],
    [video, video],
    { '@type': 'Organization' },
    { '@type': 'WebSite' },
    { '@type': 'BreadcrumbList' },
    { ...video, uploadDate: 'yesterday' },
    { ...video, thumbnailUrl: 'javascript:test' },
    { ...faq, mainEntity: [] },
    { ...faq, mainEntity: [...faq.mainEntity, ...faq.mainEntity] },
    { '@context': 'https://example.org', ...faq },
    { '@type': 'Thing', '@id': '#organization' },
    { '@type': 'Thing', nested: { '@type': 'Article' } },
  ].map((n) => JSON.stringify(n)),
])('rejects invalid or duplicate data %#', (schemaExtras) => {
  expect(parseUpdateExtras(schemaExtras).error).toBeTruthy()
  expect(updateGraph({ ...item, schemaExtras })['@graph']).toHaveLength(4)
})
