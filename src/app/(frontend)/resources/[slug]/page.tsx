import { permanentRedirect } from 'next/navigation'
import { FreeResourcePage, FreeScenarioPage } from '@/components/site/free-library/FreeLibraryPage'
import {
  resourceMeta,
  resources,
  scenarioMeta,
  activeScenarios,
  type LibraryQuery,
} from '@/lib/site/free-library'

import { moved } from '@/lib/site/free-library-redirects'
import ResourceNotFound, { metadata as missingMetadata } from './not-found'

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<LibraryQuery> }
export async function generateMetadata({ params, searchParams }: Props) {
  const { slug } = await params
  if (Object.prototype.hasOwnProperty.call(moved, slug)) return {}
  const scenario = activeScenarios().find((entry) => entry.slug === slug)
  if (scenario) return scenarioMeta(scenario, await searchParams)
  const item = resources.find((r) => r.slug === slug)
  // Let the page render the resource-specific 404 on the server.
  if (!item) return missingMetadata
  return resourceMeta(item)
}
export default async function Page({ params, searchParams }: Props) {
  const { slug } = await params
  if (Object.prototype.hasOwnProperty.call(moved, slug))
    permanentRedirect('/resources/' + moved[slug])
  const scenario = activeScenarios().find((entry) => entry.slug === slug)
  if (scenario) return <FreeScenarioPage scenario={scenario} params={await searchParams} />
  const item = resources.find((r) => r.slug === slug)
  if (!item) return <ResourceNotFound />
  return <FreeResourcePage item={item} />
}
