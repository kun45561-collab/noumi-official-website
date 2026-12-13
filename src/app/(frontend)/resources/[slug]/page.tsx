import { notFound, permanentRedirect } from 'next/navigation'
import { FreeResourcePage, FreeScenarioPage } from '@/components/site/free-library/FreeLibraryPage'
import { resourceMeta, resources, scenarioMeta, activeScenarios } from '@/lib/site/free-library'

// Earlier pilot addresses now point at the library's final, licence-cleared versions.
const moved: Record<string, string> = {
  'rfp-requirements-extraction': 'rfp-compliance-matrix-excel-skill',
  'rfp-clarification-questions': 'rfi-response-workbook-and-clarification-log',
  'technical-discovery-brief': 'discovery-call-preparation-brief',
  'solution-architecture-diagram': 'system-architecture-diagrams-with-stack-icons',
  'customer-managed-deployment-fit': 'azure-landing-zone-architecture-review-checklist',
  'rfp-requirements-traceability-matrix': 'rfp-compliance-matrix-template',
  'security-questionnaire-caiq': 'security-questionnaire-template',
  'llm-ai-security-governance-checklist': 'nist-ai-600-1-generative-ai-profile',
}
type Props = { params: Promise<{ slug: string }> }
export async function generateMetadata({ params }: Props) {
  const { slug } = await params
  if (moved[slug]) return {}
  const scenario = activeScenarios().find((entry) => entry.slug === slug)
  if (scenario) return scenarioMeta(scenario)
  const item = resources.find((r) => r.slug === slug)
  if (!item) notFound()
  return resourceMeta(item)
}
export default async function Page({ params }: Props) {
  const { slug } = await params
  if (moved[slug]) permanentRedirect('/resources/' + moved[slug])
  const scenario = activeScenarios().find((entry) => entry.slug === slug)
  if (scenario) return <FreeScenarioPage scenario={scenario} />
  const item = resources.find((r) => r.slug === slug)
  if (!item) notFound()
  return <FreeResourcePage item={item} />
}
