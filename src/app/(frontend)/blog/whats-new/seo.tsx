import type { Metadata } from 'next'
import { draftMode } from 'next/headers'
import type { ProductUpdate } from '@/payload-types'
import { artwork, urlFor, updateGraph, serializeUpdateGraph } from '@/lib/site/update-graph'
import type { UpdateSummary } from '@/lib/site/whats-new-cms'

const description =
  'Explore new Noumi features and improvements for presales teams. See what changed, follow a worked example, and try the update in your workspace.'
export async function updateMetadata(item?: ProductUpdate, filtered = false): Promise<Metadata> {
  const title = item
    ? item.metaTitle || item.title + ' | Noumi'
    : "What's New in Noumi | Product Updates for Presales"
  const text = item?.metaDescription || item?.summary || description
  const canonical = urlFor(item?.slug)
  const images = [artwork(item)]
  const social = { title: item?.ogTitle || title, description: item?.ogDescription || text, images }
  const pre =
    process.env.NEXT_PUBLIC_APP_ENV === 'local' ||
    process.env.NEXT_PUBLIC_APP_ENV === 'staging' ||
    (await draftMode()).isEnabled
  return {
    title: { absolute: title },
    description: text,
    alternates: { canonical },
    robots: { index: !pre && !filtered, follow: !pre },
    openGraph: { ...social, url: canonical, type: item ? 'article' : 'website', siteName: 'Noumi' },
    twitter: { card: 'summary_large_image', ...social },
  }
}
export function UpdateSchema({
  item,
  updates = [],
}: {
  item?: ProductUpdate
  updates?: UpdateSummary[]
}) {
  const json = serializeUpdateGraph(updateGraph(item, updates))
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />
}
