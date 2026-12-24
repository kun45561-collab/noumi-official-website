import type { ReactNode } from 'react'
import { pageGraph, visibleQuestions } from '@/lib/site/page-evidence'
import { headers } from 'next/headers'
import { getManagedJsonLd } from '@/lib/site/managed-settings'
import { StructuredData } from '@/components/site/StructuredData'
import {
  completeFeatureGraph,
  createPricingPageJsonLd,
  FEATURES_PAGE_JSON_LD,
  OFFICIAL_JSON_LD_PAGE_META,
  SITE_ENTITIES,
} from '@/lib/site/json-ld'
import {
  applyPricingTokens,
  buildPricingOffers,
  DEFAULT_PRICING_VIEW,
} from '@/lib/site/pricing-page'

const PAGE_JSON_LD_FALLBACKS = new Map<string, object>([
  ['/features', FEATURES_PAGE_JSON_LD],
  // The legacy HTML supplies its own WebPage and breadcrumbs, referencing #website.
  ['/use-cases/journalist', { '@context': 'https://schema.org', '@graph': SITE_ENTITIES }],
])

/** Route templates remount during client navigation; do not put per-page JSON-LD in the persistent layout. */
export default async function FrontendTemplate({ children }: { children: ReactNode }) {
  const pathname = (await headers()).get('x-noumi-pathname') || '/'
  const hasDefaultJsonLd =
    ['/', '/about', '/contact', '/blog', '/links', '/security', '/use-cases'].includes(pathname) ||
    pathname.startsWith('/blog/')
  const isPricing = pathname === '/pricing'
  const jsonLd =
    hasDefaultJsonLd || isPricing
      ? null
      : await getManagedJsonLd(pathname, PAGE_JSON_LD_FALLBACKS.get(pathname))
  let schema = jsonLd
  if (pathname === '/features' && jsonLd) schema = completeFeatureGraph(jsonLd)
  if (pathname === '/faqs') {
    // Dynamic import keeps the ~340 kB prototype pages payload out of every other route's bundle.
    const { getPrototypePage } = await import('@/lib/site/prototype/pages')
    schema = pageGraph(pathname, jsonLd, {
      questions: visibleQuestions(getPrototypePage('/faqs')?.html ?? ''),
    })
  } else if (isPricing) {
    // Keep the Cloudflare-bound Payload config out of template renders for every other route.
    const { getOfficialPricingPage } = await import('@/lib/site/official-cms')
    const view = await getOfficialPricingPage()
    const resolved = view.configured ? view : DEFAULT_PRICING_VIEW
    const title = resolved.metaTitle || OFFICIAL_JSON_LD_PAGE_META.pricing.title
    const description = resolved.metaDescription || OFFICIAL_JSON_LD_PAGE_META.pricing.description
    schema = pageGraph(
      pathname,
      await getManagedJsonLd(
        pathname,
        createPricingPageJsonLd({
          title,
          description,
          offers: buildPricingOffers(resolved),
        }),
      ),
      {
        questions: resolved.faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: applyPricingTokens(faq.answer, resolved),
          },
        })),
      },
    )
  } else if (['/use-cases/journalist', '/terms', '/privacy'].includes(pathname)) {
    schema = pageGraph(pathname, jsonLd)
  }
  return (
    <>
      {schema && <StructuredData data={schema} />}
      {children}
    </>
  )
}
