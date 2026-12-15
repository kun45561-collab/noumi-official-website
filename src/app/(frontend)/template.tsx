import type { ReactNode } from 'react'
import { pageGraph, visibleQuestions } from '@/lib/site/page-evidence'
import { headers } from 'next/headers'
import { getManagedJsonLd } from '@/lib/site/managed-settings'
import { StructuredData } from '@/components/site/StructuredData'
import {
  completeFeatureGraph,
  FEATURES_PAGE_JSON_LD,
  PRICING_PAGE_JSON_LD,
  SITE_ENTITIES,
} from '@/lib/site/json-ld'

const PAGE_JSON_LD_FALLBACKS = new Map<string, object>([
  ['/features', FEATURES_PAGE_JSON_LD],
  ['/pricing', PRICING_PAGE_JSON_LD],
  // The legacy HTML supplies its own WebPage and breadcrumbs, referencing #website.
  ['/use-cases/journalist', { '@context': 'https://schema.org', '@graph': SITE_ENTITIES }],
])

/** Route templates remount during client navigation; do not put per-page JSON-LD in the persistent layout. */
export default async function FrontendTemplate({ children }: { children: ReactNode }) {
  const pathname = (await headers()).get('x-noumi-pathname') || '/'
  const hasDefaultJsonLd =
    ['/', '/about', '/contact', '/blog', '/links', '/security', '/use-cases'].includes(pathname) ||
    pathname.startsWith('/blog/')
  const jsonLd = hasDefaultJsonLd
    ? null
    : await getManagedJsonLd(pathname, PAGE_JSON_LD_FALLBACKS.get(pathname))
  let schema = jsonLd
  if (pathname === '/features' && jsonLd) schema = completeFeatureGraph(jsonLd)
  if (pathname === '/faqs') {
    const { getPrototypePage } = await import('@/lib/site/prototype/pages')
    schema = pageGraph(pathname, jsonLd, {
      questions: visibleQuestions(getPrototypePage('/faqs')?.html ?? ''),
    })
  } else if (['/use-cases/journalist', '/pricing', '/terms', '/privacy'].includes(pathname)) {
    schema = pageGraph(pathname, jsonLd)
  }
  return (
    <>
      {schema && <StructuredData data={schema} />}
      {children}
    </>
  )
}
