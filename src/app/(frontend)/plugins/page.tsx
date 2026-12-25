import type { Metadata } from 'next'
import { isUnfilteredPluginQuery, readPluginQuery, type PluginQuery } from '@/lib/site/plugin-query'

import { PluginsDirectory } from '@/components/site/plugins/PluginsDirectory'
import {
  buildPluginsCollectionJsonLd,
  createPluginsHubMetadata,
  serializePluginJsonLd,
} from '@/lib/site/plugins-seo'

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  return createPluginsHubMetadata(isUnfilteredPluginQuery(await searchParams))
}

type Props = {
  searchParams: Promise<PluginQuery>
}

export default async function PluginsPage({ searchParams }: Props) {
  const { initialWorkflow, initialQuery } = readPluginQuery(await searchParams)
  const jsonLd = buildPluginsCollectionJsonLd()

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializePluginJsonLd(jsonLd) }}
      />
      <PluginsDirectory
        activeCategory="all"
        initialQuery={initialQuery}
        initialWorkflow={initialWorkflow}
      />
    </>
  )
}
