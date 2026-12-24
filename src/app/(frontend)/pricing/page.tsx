import './pricing-layout.css'
import { PricingPageContent } from '@/components/site/pricing/PricingPageContent'
import { createManagedMetadata } from '@/lib/site/managed-settings'
import { OFFICIAL_JSON_LD_PAGE_META } from '@/lib/site/json-ld'
import { getOfficialPricingPage } from '@/lib/site/official-cms'
import { DEFAULT_PRICING_VIEW } from '@/lib/site/pricing-page'

export async function generateMetadata() {
  const view = await getOfficialPricingPage()
  const resolved = view.configured ? view : DEFAULT_PRICING_VIEW
  return createManagedMetadata({
    title: resolved.metaTitle || OFFICIAL_JSON_LD_PAGE_META.pricing.title,
    description: resolved.metaDescription || OFFICIAL_JSON_LD_PAGE_META.pricing.description,
    pathname: '/pricing',
    image: resolved.ogImageUrl,
  })
}

export default async function Page() {
  const view = await getOfficialPricingPage()
  return <PricingPageContent view={view.configured ? view : DEFAULT_PRICING_VIEW} />
}
