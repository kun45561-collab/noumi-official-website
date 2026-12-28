import { assetFor, pathFor, root } from './free-library-paths'
import { renamedResources } from './free-library-slugs'

// OpenNext keeps middleware response headers but can drop NextResponse.next's status.
export const missingResourceHeader = 'x-noumi-missing-resource'

// Earlier pilot addresses now point at the library's final, licence-cleared versions.
export const moved: Record<string, string> = {
  'rfp-requirements-extraction': 'rfp-compliance-matrix-excel-skill',
  'rfp-clarification-questions': 'rfi-response-workbook-and-clarification-log',
  'technical-discovery-brief': 'discovery-call-preparation-brief',
  'solution-architecture-diagram': 'system-architecture-diagrams-with-stack-icons',
  'customer-managed-deployment-fit': 'azure-landing-zone-architecture-review-checklist',
  'rfp-requirements-traceability-matrix': 'rfp-compliance-matrix-template',
  'security-questionnaire-caiq': 'security-questionnaire-template',
  'llm-ai-security-governance-checklist': 'nist-ai-600-1-generative-ai-profile',
}

// Only the old folder and its matching primary filename move. Examples and previews keep their names.
const renamed = new Map(Object.entries(renamedResources))
const assetPrefix = assetFor('')

export function getRenamedResourceRedirect(pathname: string): string | null {
  if (pathname.startsWith(root + '/')) {
    const current = renamed.get(pathname.slice(root.length + 1))
    return current ? pathFor(current) : null
  }

  if (!pathname.startsWith(assetPrefix)) return null
  const separator = pathname.indexOf('/', assetPrefix.length)
  if (separator < 0) return null
  const old = pathname.slice(assetPrefix.length, separator)
  const current = renamed.get(old)
  if (!current) return null
  const file = pathname.slice(separator + 1)
  const name = file.startsWith(old + '.') ? current + file.slice(old.length) : file
  return assetFor(current + '/' + name)
}
