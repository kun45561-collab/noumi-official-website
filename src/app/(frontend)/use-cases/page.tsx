import { PrototypePage } from '@/components/site/prototype/PrototypePage'
import { StructuredData } from '@/components/site/StructuredData'
import { SITE_ENTITIES } from '@/lib/site/json-ld'
import { OFFICIAL_SITE_URL } from '@/lib/site/official-site'
import { PRESALES_PLAYBOOK_PATH } from '@/lib/site/usecase-library-routes'
import content from '@/components/site/official/use-cases/content.json'
import { prototypeMetadata } from '@/lib/site/prototype/pages'
import '../prototype-pages.css'
import '@/components/site/library-chrome.css'
import './playbook.css'

export function generateMetadata() {
  return prototypeMetadata('/use-cases', {
    image: '/assets/social/og-use-cases-v2.png',
    supersededImage: '/api/media/file/Noumi-OG-UseCases-1200x630.png',
  })
}
export default function Page() {
  const url = new URL(PRESALES_PLAYBOOK_PATH, OFFICIAL_SITE_URL).href
  return (
    <>
      <StructuredData data={{
        '@context': 'https://schema.org',
        '@graph': [
          ...SITE_ENTITIES,
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: OFFICIAL_SITE_URL + '/' },
              { '@type': 'ListItem', position: 2, name: 'Use Cases', item: url },
            ],
          },
          {
            '@type': 'CollectionPage',
            '@id': url + '#webpage',
            url,
            inLanguage: 'en',
            name: 'AI Use Cases for Presales and Solution Consultants',
            description: 'From discovery to sign-off, deliver with factual accuracy and professional quality.',
            isPartOf: { '@id': new URL('/#website', url).href },
            publisher: { '@id': new URL('/#organization', url).href },
            mainEntity: { '@id': url + '#deliverables' },
          },
          {
            '@type': 'ItemList',
            '@id': url + '#deliverables',
            name: 'Explore Presales Deliverables',
            numberOfItems: content.cases.length,
            itemListElement: content.cases.map(({ title }, i) => ({
              '@type': 'ListItem', position: i + 1, name: title,
            })),
          },
        ],
      }} />
      <PrototypePage route={PRESALES_PLAYBOOK_PATH} />
    </>
  )
}
