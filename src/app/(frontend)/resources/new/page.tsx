import { permanentRedirect } from 'next/navigation'
import { activeScenarios, root, scenarioPath, type LibraryQuery } from '@/lib/site/free-library'

// Retire the batch listing without breaking previously shared filters.
export default async function Page({ searchParams }: { searchParams: Promise<LibraryQuery> }) {
  const { type, stage, q } = await searchParams
  const scenario = activeScenarios().find((s) => s.slug === stage)
  const path = scenario ? scenarioPath(scenario.slug) : root
  const params = new URLSearchParams()
  if (typeof type === 'string' && ['template', 'skill', 'guide', 'example'].includes(type))
    params.set('type', type)
  if (typeof q === 'string' && q.trim()) params.set('q', q.trim())
  permanentRedirect(path + (params.size ? '?' + params.toString() : ''))
}
