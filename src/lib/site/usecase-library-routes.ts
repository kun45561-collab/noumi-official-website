export const USECASE_LIBRARY_PATH = '/use-cases-library'
export const PRESALES_PLAYBOOK_PATH = '/use-cases'

export const ALL_USE_CASES = { slug: 'all', label: 'All', href: USECASE_LIBRARY_PATH }

export const USECASE_CATEGORIES = [
  { slug: 'rp', label: 'Requirements Analysis' },
  { slug: 'proposals-documents', label: 'Proposals & Documents' },
  { slug: 'diagrams', label: 'Diagrams' },
  { slug: 'presentations', label: 'Presentations' },
  { slug: 'quotes-spreadsheets', label: 'Quotes & Spreadsheets' },
  { slug: 'research-business-cases', label: 'Research & Business Cases' },
  { slug: 'app-prototype', label: 'App & Prototype' },
].map((entry) => ({ ...entry, href: `${USECASE_LIBRARY_PATH}/${entry.slug}` }))

export const USECASE_FILTERS = [ALL_USE_CASES, ...USECASE_CATEGORIES]
export const USECASE_MENU_LINKS = [
  ...USECASE_CATEGORIES.map(({ label, href }) => ({ label, href })),
  { label: 'Presales Playbook', href: PRESALES_PLAYBOOK_PATH },
]

const publicSlugs: Record<string, string> = {
  "contract-review-bid-conditions": "contract-review-checklist",
  "buyer-priority-competitive-comparison": "competitor-comparison",
  "historical-win-loss-analysis": "win-loss-analysis",
  "go-no-go-recommendation": "go-no-go-decision",
  "stakeholder-brief-mutual-action-plan": "mutual-action-plan",
  "evaluation-meeting-agenda-talk-track": "customer-evaluation-meeting-agenda",
  "presales-roi-model": "roi-calculator",
  "competitive-battlecard": "battlecard",
  "customer-evaluation-deck": "sales-presentation",
  "meeting-follow-up-action-plan": "meeting-follow-up-email",
  "requirements-document-package": "brd",
  "customer-discovery-research": "account-research",
  "translate-documents-preserve-formatting": "document-translation",
  "documents-from-company-template": "ai-document-generator",
  "requirements-consistency-check": "requirements-traceability-matrix",
  "requirement-change-impact": "change-impact-analysis",
  "bpmn-swimlane-diagram": "ai-bpmn-generator",
  "hand-sketch-to-flowchart": "ai-flowchart-generator",
  "database-entity-relationship-diagram": "ai-erd-generator",
  "architecture-deployment-diagrams": "ai-architecture-diagram-generator",
  "project-gantt-chart-timeline": "implementation-timeline",
  "complex-solution-visualization": "solution-architecture-diagram",
  "polish-technical-diagrams": "how-to-make-professional-diagrams",
  "translate-diagram-text": "translate-text-in-an-image",
  "interactive-prototype-from-frd": "ai-prototype-generator"
}

export function libraryPath(slug: string) {
  return slug === 'all' ? USECASE_LIBRARY_PATH : `${USECASE_LIBRARY_PATH}/${publicSlugs[slug] || slug}`
}
