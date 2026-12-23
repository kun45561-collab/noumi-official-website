import type { ProductUpdate } from '@/payload-types'
import { OFFICIAL_OG_IMAGE, OFFICIAL_LOGO } from '@/lib/site/official-site'
import { buildPreferredAbsoluteUrl, PREFERRED_SITE_URL } from '@/lib/site/url'
import { updatePath } from './update-fields'
import { parseUpdateExtras } from './update-extras'

export const productionURL = 'https://noumi.ai'
export const updateOrigin =
  process.env.NEXT_PUBLIC_APP_ENV === 'production' ? productionURL : PREFERRED_SITE_URL
type Article = Partial<
  Pick<
    ProductUpdate,
    | 'slug'
    | 'title'
    | 'lead'
    | 'releaseDate'
    | 'updatedAt'
    | 'ogImage'
    | 'previewKind'
    | 'cover'
    | 'schemaExtras'
  >
>
export function artwork(item?: Article, origin = updateOrigin) {
  for (const media of [item?.ogImage, item?.previewKind === 'media' ? item?.cover : null]) {
    if (media && typeof media === 'object' && media.url && media.mimeType?.startsWith('image/')) {
      const src = new URL(media.url, updateOrigin)
      if (
        src.origin === new URL(updateOrigin).origin ||
        ['localhost', '127.0.0.1'].includes(src.hostname)
      )
        return buildPreferredAbsoluteUrl(src.pathname + src.search, origin)
      return src.href
    }
  }
  return buildPreferredAbsoluteUrl(OFFICIAL_OG_IMAGE, origin)
}
export const urlFor = (slug?: string, origin = updateOrigin) =>
  buildPreferredAbsoluteUrl(slug ? updatePath + '/' + slug : updatePath, origin)

export function updateGraph(
  item?: Article,
  updates: Pick<ProductUpdate, 'slug' | 'title'>[] = [],
  origin = updateOrigin,
) {
  const absolute = (path: string) => buildPreferredAbsoluteUrl(path, origin)
  const home = absolute('/')
  const org = {
    '@type': 'Organization',
    '@id': home + '#organization',
    name: 'Noumi',
    url: home,
    logo: absolute(OFFICIAL_LOGO),
  }
  const site = {
    '@type': 'WebSite',
    '@id': home + '#website',
    name: 'Noumi',
    url: home,
    publisher: { '@id': org['@id'] },
  }
  const url = urlFor(item?.slug, origin)
  const common = { url, isPartOf: { '@id': site['@id'] } }
  const structured = item
    ? [
        {
          ...common,
          '@type': 'Article',
          headline: item.title,
          description: item.lead,
          datePublished: item.releaseDate?.slice(0, 10),
          dateModified: item.updatedAt,
          author: { '@id': org['@id'] },
          publisher: { '@id': org['@id'] },
          image: artwork(item, origin),
          mainEntityOfPage: url,
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            ['Blog', absolute('/blog')],
            ['What’s New', urlFor(undefined, origin)],
            [item.title, url],
          ].map(([name, value], i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name,
            item: value,
          })),
        },
      ]
    : [
        {
          ...common,
          '@type': 'CollectionPage',
          name: 'What’s New',
          mainEntity: {
            '@type': 'ItemList',
            numberOfItems: updates.length,
            itemListElement: updates.map((u, i) => ({
              '@type': 'ListItem',
              position: i + 1,
              name: u.title,
              url: urlFor(u.slug, origin),
            })),
          },
        },
      ]

  const extra = parseUpdateExtras(item?.schemaExtras)
  return { '@context': 'https://schema.org', '@graph': [org, site, ...structured, ...extra.nodes] }
}

export function serializeUpdateGraph(graph: ReturnType<typeof updateGraph>, indent?: number) {
  return JSON.stringify(graph, null, indent).replace(/</g, '\\u003c')
}
