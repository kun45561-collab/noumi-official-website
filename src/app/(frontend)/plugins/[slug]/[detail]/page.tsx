import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { examplesFor } from '@/components/site/plugins/exampleLibrary'
import { walkthroughs } from '@/components/site/plugins/guidedPlugins'
import { PluginDetailView } from '@/components/site/plugins/PluginDetailView'
import { RelatedLibraryCards } from '@/components/site/plugins/RelatedLibraryCards'
import { getPluginBySlug, getCrossClusterLinks } from '@/lib/site/plugins-catalog'
import {
  buildPluginDetailJsonLd,
  createPluginDetailMetadata,
  serializePluginJsonLd,
} from '@/lib/site/plugins-seo'

type Props = {
  params: Promise<{ slug: string; detail: string }>
}

async function getDetail(params: Props['params']) {
  const { slug: category, detail } = await params
  const item = getPluginBySlug(detail)
  if (!item || item.category !== category) notFound()
  return item
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return createPluginDetailMetadata(await getDetail(params))
}

export default async function PluginDetailPage({ params }: Props) {
  const item = await getDetail(params)
  const jsonLd = buildPluginDetailJsonLd(item, walkthroughs[item.slug]?.lead ?? item.summary)

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializePluginJsonLd(jsonLd) }}
      />
      <PluginDetailView
        item={item}
        examples={examplesFor(item.slug)}
        relatedResources={<RelatedLibraryCards links={getCrossClusterLinks(item)} />}
      />
    </>
  )
}
