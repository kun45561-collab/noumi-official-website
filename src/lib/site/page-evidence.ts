import { NOUMI_OFFERS, SITE_ENTITIES, type JsonLdObject } from './json-ld'
import { OFFICIAL_SITE_URL } from './official-site'

/** Only the reviewed FAQ export is parsed. Use the same visible question and answer text. */
export function visibleQuestions(html: string) {
  const text = (value: string) =>
    value
      .replace(/<[^>]+>/g, '')
      .replace(/&amp;/g, '&')
      .replace(/&nbsp;/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  return Array.from(
    html.matchAll(/<details\b[^>]*data-prototype-faq[^>]*>([\s\S]*?)<\/details>/gi),
    ([, block]) => {
      const name = text(block.match(/<summary\b[^>]*>([\s\S]*?)<\/summary>/i)?.[1] ?? '')
      const answer = text(block.match(/<p class="faq-answer">([\s\S]*?)<\/p>/i)?.[1] ?? '')
      return { '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text: answer } }
    },
  ).filter((q) => q.name && q.acceptedAnswer.text)
}

type Evidence = {
  questions?: ReturnType<typeof visibleQuestions>
  posts?: { slug: string; title: string }[]
}

export function pageGraph(path: string, schema: object | null, evidence: Evidence = {}) {
  if (schema && !('@graph' in schema) && !('@type' in schema)) return schema
  if (!schema && !evidence.posts && !evidence.questions) return null
  const root = schema as JsonLdObject | null
  const source: JsonLdObject[] = Array.isArray(root?.['@graph'])
    ? root['@graph']
    : root
      ? [root]
      : []
  const graph = source.map((node) => {
    if (path === '/' && node['@type'] === 'SoftwareApplication' && !node.offers)
      return { ...node, offers: [NOUMI_OFFERS[0]] }
    if ((path === '/links' || path === '/blog') && node['@type'] === 'WebPage')
      return { ...node, '@type': 'CollectionPage' }
    return node
  })
  function replace(node: JsonLdObject) {
    const i = graph.findIndex((n) => n['@type'] === node['@type'])
    if (i === -1) graph.push(node)
    else graph[i] = { ...graph[i], ...node }
  }
  if (evidence.questions?.length) replace({ '@type': 'FAQPage', mainEntity: evidence.questions })
  if (evidence.posts?.length) {
    replace({
      '@type': 'ItemList',
      numberOfItems: evidence.posts.length,
      itemListElement: evidence.posts.map(({ slug, title }, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: title,
        url: OFFICIAL_SITE_URL + '/blog/' + slug,
      })),
    })
  }
  for (const entity of SITE_ENTITIES) {
    if (!graph.some((node) => node['@type'] === entity['@type'] || node['@id'] === entity['@id']))
      graph.push(entity)
  }
  return { '@context': 'https://schema.org', '@graph': graph }
}
