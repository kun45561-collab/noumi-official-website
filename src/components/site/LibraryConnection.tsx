import Link from 'next/link'
import { bySlug, pathFor } from '@/lib/site/free-library'
import { libraryPath } from '@/lib/site/usecase-library-routes'
import { getPublishedUseCaseLibrary } from '@/lib/site/usecase-library-cms'
import { IconArrow } from './free-library/icons'

// Editorial pairs only. The download and the demo illustrate the same task
// with separate examples. Keep both catalogues and their assets independent.
const connections = [
  {
    resource: 'consulting-proposal-template',
    workflow: 'consulting-proposal-example',
    task: 'Revise a consulting proposal for an $8,000 budget',
    checkPublication: true,
  },
  {
    resource: 'security-questionnaire-template',
    alsoFor: 'security-questionnaire-evidence-check-skill',
    workflow: 'security-questionnaire-response',
    task: 'Review a security questionnaire in Excel',
    checkPublication: true,
  },
  {
    resource: 'account-research-brief-for-a-first-sales-call',
    workflow: 'account-research',
    task: 'Research a target customer account',
  },
  {
    resource: 'discovery-call-summary-and-follow-up-skill',
    workflow: 'meeting-follow-up-email',
    task: 'Write a meeting follow-up email',
  },
  {
    resource: 'executive-demo-opening-and-value-story-deck',
    workflow: 'sales-presentation',
    task: 'Build a tailored sales presentation',
  },
  {
    resource: 'mutual-action-plan-and-close-timeline',
    workflow: 'mutual-action-plan',
    task: 'Create a mutual action plan',
  },
  {
    resource: 'auto-routed-architecture-diagrams-in-draw-io',
    workflow: 'ai-erd-generator',
    task: 'Design an entity relationship diagram',
  },
  {
    resource: 'aws-architecture-diagrams-in-draw-io',
    workflow: 'ai-architecture-diagram-generator',
    task: 'Map a system architecture diagram',
  },
  {
    resource: 'system-architecture-diagrams-with-stack-icons',
    workflow: 'solution-architecture-diagram',
    task: 'Build a solution architecture diagram',
  },
  {
    resource: 'rfp-bid-no-bid',
    workflow: 'go-no-go-decision',
    task: 'Evaluate a bid qualification decision',
  },
  {
    resource: 'enterprise-it-and-cloud-rfp-response-template',
    workflow: 'solution-proposal',
    task: 'Draft a Technical Proposal',
  },
  {
    resource: 'rfp-compliance-matrix-template',
    workflow: 'rfp-compliance-matrix',
    task: 'Complete an RFP compliance matrix',
  },
  {
    resource: 'three-year-saas-tco-and-roi-calculator',
    workflow: 'roi-calculator',
    task: 'Estimate customer return on investment',
  },
  {
    resource: 'software-implementation-kickoff-roadmap-deck',
    workflow: 'implementation-timeline',
    task: 'Plan a customer implementation timeline',
  },
  {
    resource: 'competitive-battlecard-and-objection-playbook',
    workflow: 'battlecard',
    task: 'Build a competitive sales battlecard',
  },
  {
    resource: 'weighted-competitor-feature-and-tco-evaluation',
    workflow: 'competitor-comparison',
    task: 'Compare capabilities across key competitors',
  },
  {
    resource: 'multi-deal-win-loss-and-competitor-dashboard',
    workflow: 'win-loss-analysis',
    task: 'Analyze deal wins and losses',
  },
]

export async function LibraryConnection(from: { resource: string } | { workflow: string }) {
  const isDemo = 'workflow' in from
  const pair = connections.find((p) =>
    isDemo
      ? p.workflow === from.workflow
      : p.resource === from.resource || p.alsoFor === from.resource,
  )
  if (!pair) return null
  const item = bySlug(isDemo ? pair.resource : from.resource)
  if (!item) return null
  // A branch preview may use a shared CMS that has not run the content migration yet.
  if (!isDemo && pair.checkPublication) {
    const published = await getPublishedUseCaseLibrary()
    if (!published.some(({ slug }) => slug === pair.workflow)) return null
  }

  return (
    <aside className="library-connection">
      <span>{isDemo ? 'Open free resource' : 'Related workflow demo'}</span>
      <Link href={isDemo ? pathFor(pair.resource) : libraryPath(pair.workflow)} prefetch={false}>
        {isDemo ? item.title : pair.task} <IconArrow size={18} />
      </Link>
    </aside>
  )
}
