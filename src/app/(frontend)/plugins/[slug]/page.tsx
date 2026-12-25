import type { Metadata } from 'next'
import { isUnfilteredPluginQuery, readPluginQuery, type PluginQuery } from '@/lib/site/plugin-query'
import { notFound } from 'next/navigation'

import { PluginsDirectory } from '@/components/site/plugins/PluginsDirectory'
import { getCategoryBySlug, getPluginsByCategory } from '@/lib/site/plugins-catalog'
import {
  buildPluginsCollectionJsonLd,
  createPluginCategoryMetadata,
  serializePluginJsonLd,
} from '@/lib/site/plugins-seo'

type Props = {
  params: Promise<{ slug: string }>
  searchParams: Promise<PluginQuery>
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { slug } = await params
  const category = getCategoryBySlug(slug)
  return category
    ? createPluginCategoryMetadata(category, isUnfilteredPluginQuery(await searchParams))
    : {}
}

export default async function PluginCategoryPage({ params, searchParams }: Props) {
  const { slug } = await params
  const category = getCategoryBySlug(slug)
  if (!category) notFound()

  const { initialWorkflow, initialQuery } = readPluginQuery(await searchParams)
  const items =
    initialWorkflow === 'all' && !initialQuery.trim()
      ? getPluginsByCategory(category.id)
      : undefined
  const jsonLd = buildPluginsCollectionJsonLd(category, items)

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializePluginJsonLd(jsonLd) }}
      />
      <PluginsDirectory
        activeCategory={category.id}
        initialQuery={initialQuery}
        initialWorkflow={initialWorkflow}
      />
    </>
  )
}
