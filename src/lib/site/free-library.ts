import { supplementFor } from './free-library-supplements'
import { presalesRevisions } from './presales-revisions'
import { listingGraph, type ListingContext } from './free-library-browse'
import { SITE_ENTITIES } from './json-ld'
import data from './free-library-catalog.json'
import previewBounds from './free-library-preview-heights.json'
import edition from './proposal-edition.json'
import type { Metadata } from 'next'
import { createOfficialMetadata, OFFICIAL_SITE_URL } from './official-site'

import { assetFor, pathFor, root } from './free-library-paths'
import {
  articleTerms,
  matchesResourceType,
  rankResources,
  resourceIndex,
  resourceTerms,
} from './free-library-search'
import { resourcePage } from './free-library-pagination'
import { fileFormat } from './free-library-formats'

export { assetFor, pathFor, root }

export type Sub = { code: string; name: string; text: string }
export type Scenario = {
  code: string
  slug: string
  name: string
  label: string
  title: string
  lead: string
  metaTitle: string
  metaDescription: string
  tint: string
  subs: Sub[]
  steps: { heading: string; text: string }[]
}

const topic = (code: string, name: string, text: string): Sub => ({ code, name, text })
export const scenarios: Scenario[] = [
  {
    code: 'S01',
    slug: 'discovery-qualification',
    name: 'Discovery',
    label: 'Discovery & qualification',
    title: 'Free presales discovery and MEDDPICC qualification skills',
    lead: 'Solutions engineers turn call notes and account filings into stakeholder maps and MEDDPICC scorecards so active deals earn engineering time.',
    metaTitle: 'Discovery Call & Deal Qualification Templates — Noumi',
    metaDescription:
      'Use free account briefs, stakeholder mapping skills and MEDDPICC scorecards with no sign-up. Check sample deal audits to verify depth.',
    tint: '#f1e4c9',
    subs: [
      topic(
        'S01.1',
        'Account research',
        'Compile first-call briefs, Notion technical syntheses and codebase graphs from public docs.',
      ),
      topic(
        'S01.2',
        'Discovery calls & follow-up',
        'Structure call preparation briefs and extract summaries or follow-up tasks from Notion notes.',
      ),
      topic(
        'S01.3',
        'Stakeholders & account planning',
        'Run stakeholder mapping and account planning skills to chart economic buyers and committees.',
      ),
      topic(
        'S01.4',
        'Deal qualification',
        'Audit active opportunities with MEDDPICC scorecards and pipeline risk review skills.',
      ),
    ],
    steps: [
      {
        heading: 'Assemble the account brief',
        text: 'Feed public filings and technical docs into the research brief before your opening discovery meeting.',
      },
      {
        heading: 'Extract tasks from meeting notes',
        text: 'Pass raw Notion meeting notes through the summary skill to draft buyer follow-ups and stakeholder maps.',
      },
      {
        heading: 'Grade deal gaps against MEDDPICC',
        text: 'Compare sample MEDDPICC audits against your opportunity notes to flag missing buyer evidence early.',
      },
    ],
  },
  {
    code: 'S02',
    slug: 'demo-storytelling',
    name: 'Demo',
    label: 'Demo & prototypes',
    title: 'Free presales demo storyboards, decks and prototype skills',
    lead: 'Presales engineers turn buyer workflows into demo storyboards, HTML prototypes and executive one-pagers that answer technical scrutiny.',
    metaTitle: 'Demo Storyboard Decks & HTML Prototype Skills — Noumi',
    metaDescription:
      'Open free Slidev demo skills, journey storyboards and HTML prototype skills with no sign-up. Preview sample decks to check the layout.',
    tint: '#f4dcd6',
    subs: [
      topic(
        'S02.1',
        'Demo storylines & executive decks',
        'Draft workflow storyboards, Slidev talks and executive value decks from discovery findings.',
      ),
      topic(
        'S02.2',
        'Interactive prototypes & dashboards',
        'Create clickable HTML prototypes, executive dashboards and PoC portals with interface skills.',
      ),
      topic(
        'S02.3',
        'Objection handling & follow-up',
        'Prepare technical objection responses and concise executive one-pagers for internal champions.',
      ),
    ],
    steps: [
      {
        heading: 'Map the customer workflow storyboard',
        text: 'Outline the buyer journey and value opening deck before configuring your live product screens.',
      },
      {
        heading: 'Assemble an interactive HTML prototype',
        text: 'Run the prototype or dashboard skill on sample buyer data after reviewing the rendered example output.',
      },
      {
        heading: 'Send a post-demo executive summary',
        text: 'Use the objection and one-pager skills to document technical answers for stakeholders outside the meeting.',
      },
    ],
  },
  {
    code: 'S03',
    slug: 'poc-pov',
    name: 'PoC',
    label: 'PoC & mutual plans',
    title: 'Free PoC charters, POV plans and mutual action plan trackers',
    lead: 'Solutions teams convert target go-live dates and test cases into PoC charters, mutual action plans and executive readouts that prevent pilot drift.',
    metaTitle: 'PoC Charter, Success Criteria & MAP Checklists — Noumi',
    metaDescription:
      'Access free PoC charters, MAP trackers, n8n patterns and Azure checklists with no sign-up. Review sample memos to see pass thresholds.',
    tint: '#dde9d2',
    subs: [
      topic(
        'S03.1',
        'PoC charters & success criteria',
        'Define test plans, go/no-go memos and SaaS pilot agreements before engineering work begins.',
      ),
      topic(
        'S03.2',
        'Mutual action plans',
        'Build multi-workstream close timelines backward from the customer target launch date.',
      ),
      topic(
        'S03.3',
        'PoC builds & readiness reviews',
        'Apply MCP designs, n8n RAG patterns and Azure checklists to verify technical pilot builds.',
      ),
      topic(
        'S03.4',
        'Risk tracking & readouts',
        'Maintain risk registers, deal exit reviews and executive readouts during the evaluation.',
      ),
    ],
    steps: [
      {
        heading: 'Draft the PoC charter early',
        text: 'Adapt the charter and test plan to fix scope boundaries with buyer stakeholders before deployment.',
      },
      {
        heading: 'Sequence workstreams from launch dates',
        text: 'Enter legal, security and integration milestones into the mutual action plan tracker with named owners.',
      },
      {
        heading: 'Deliver the executive pilot readout',
        text: 'Compile test outcomes and risk mitigations into the readout memo for the commercial sign-off meeting.',
      },
    ],
  },
  {
    code: 'S04',
    slug: 'architecture-diagrams',
    name: 'Architecture',
    label: 'Architecture & diagrams',
    title: 'Free architecture diagram skills and reference architectures',
    lead: 'Solutions architects turn system specs into Draw.io topologies, C4 code diagrams, ADRs and STRIDE threat models ready for customer InfoSec review.',
    metaTitle: 'Solution Architecture Diagrams & C4 Templates — Noumi',
    metaDescription:
      'Use free Draw.io skills, Mermaid C4 templates, RAG blueprints and STRIDE models with no sign-up. Inspect sample SVGs to check detail.',
    tint: '#d7e5f2',
    subs: [
      topic(
        'S04.1',
        'Architecture diagrams with AI',
        'Produce Draw.io files, SVG flows, HTML visuals and Excalidraw canvases from system notes.',
      ),
      topic(
        'S04.2',
        'Diagrams as code & ADRs',
        'Maintain PlantUML C4 templates, Mermaid diagrams, YAML recipes and Markdown ADR records.',
      ),
      topic(
        'S04.3',
        'Icon libraries',
        'Standardize technical topologies with Kubernetes Visio stencils and Excalidraw pattern sets.',
      ),
      topic(
        'S04.4',
        'AI, RAG & cloud reference architectures',
        'Adapt AWS private VPC GenAI designs, Azure RAG blueprints and Google Cloud review skills.',
      ),
      topic(
        'S04.5',
        'Threat modelling & security reviews',
        'Run OWASP Threat Dragon STRIDE examples, AWS Threat Composer models and Azure checklists.',
      ),
    ],
    steps: [
      {
        heading: 'Pick a matching cloud blueprint',
        text: 'Select an AWS, Azure or Google Cloud reference file that matches the customer hosting boundary.',
      },
      {
        heading: 'Render topologies from plain text',
        text: 'Generate editable Draw.io, Mermaid or PlantUML diagrams and log key trade-offs inside a Markdown ADR.',
      },
      {
        heading: 'Check threats before security review',
        text: 'Walk data flows against the STRIDE examples and landing zone checklists ahead of InfoSec meetings.',
      },
    ],
  },
  {
    code: 'S05',
    slug: 'integration-api-migration',
    name: 'Integration',
    label: 'Integration & migration',
    title: 'Free API integration, SSO and data migration checklists',
    lead: 'Presales engineers document Microsoft Entra SSO, API specs, ETL rules and cutover checklists from customer schemas so handoffs hold up at launch.',
    metaTitle: 'API Integration, Data Mapping & Cutover Guides — Noumi',
    metaDescription:
      'Open free API spec templates, Entra SCIM guides, ETL rules and cutover checklists with no sign-up. Inspect previews to verify gate detail.',
    tint: '#e2e4f6',
    subs: [
      topic(
        'S05.1',
        'SSO, SCIM & API gateways',
        'Specify external API interfaces, Azure API Management gateways and Entra SSO or SCIM setups.',
      ),
      topic(
        'S05.2',
        'Data mapping & integration topology',
        'Document source-to-target ETL rules alongside hybrid cloud and API data-flow diagrams.',
      ),
      topic(
        'S05.3',
        'Migration & cutover readiness',
        'Review Zero Trust VPN skills, Azure SQL or VMware checklists and production cutover gates.',
      ),
    ],
    steps: [
      {
        heading: 'Define identity and gateway specs',
        text: 'Fill in the external API template and Microsoft Entra SCIM guide with the customer security architect.',
      },
      {
        heading: 'Record field-level ETL mapping rules',
        text: 'Pair source-to-target transformation rules with a hybrid data-flow diagram so delivery engineers see exact payloads.',
      },
      {
        heading: 'Verify readiness before production cutover',
        text: 'Run the Zero Trust skill and SQL or VMware checklists against target environments before cutover.',
      },
    ],
  },
  {
    code: 'S06',
    slug: 'rfp-security-compliance',
    name: 'RFP & security',
    label: 'RFP, security & compliance',
    title: 'RFP response, security questionnaire and compliance templates',
    lead: 'Qualify bids, track RFI questions and document security evidence with free resources from Noumi, an AI workspace for presales teams.',
    metaTitle: 'RFP & Security Templates for a 3-Step Review | Noumi',
    metaDescription:
      'Download free Excel compliance matrices, GDPR DPA templates and RFP skills. Preview actual workbook tabs and AI skill prompts with no sign-up.',
    tint: '#e3dbf5',
    subs: [
      topic(
        'S06.1',
        'Bid decisions & RFP responses',
        'Qualify bids with a pursuit scorecard, log RFI questions and draft enterprise RFP responses.',
      ),
      topic(
        'S06.2',
        'Compliance matrices & vendor scoring',
        'Build Excel traceability matrices and test SaaS bids on a weighted vendor scorecard.',
      ),
      topic(
        'S06.3',
        'Security questionnaires',
        'Extract buyer security PDF forms and map compliance proof in a cloud and AI workbook.',
      ),
      topic(
        'S06.4',
        'Data privacy agreements',
        'Check customer privacy drafts or share GDPR DPA, EU SCC, UK DPIA and HIPAA BAA templates.',
      ),
      topic(
        'S06.5',
        'Cloud security & AI governance',
        'Map controls across ISO 27001, SOC 2, FedRAMP, Azure security checklists and the EU AI Act.',
      ),
    ],
    steps: [
      {
        heading: 'Qualify the bid',
        text: 'Before bidding, check whether your team can meet every mandatory RFP requirement by the deadline.',
      },
      {
        heading: 'Map requirements and questions',
        text: 'Cite evidence for each RFP clause in the matrix. Assign unresolved questions in the RFI tracker.',
      },
      {
        heading: 'Review security evidence',
        text: 'Before sharing security evidence, ask the control owner to verify the product, deployment and audit period.',
      },
    ],
  },
  {
    code: 'S07',
    slug: 'business-case-roi',
    name: 'Business case',
    label: 'Business case & ROI',
    title: 'ROI, TCO calculator and business case templates',
    lead: 'Calculate multi-year SaaS TCO, size Azure and AI workload spend and build CFO-ready business cases for presales teams defending deal budgets.',
    metaTitle: 'ROI, TCO & Business Case Templates (Free) — Noumi',
    metaDescription:
      'Download free ROI calculators, SaaS TCO workbooks, Azure cost skills and CFO decks. Inspect sheet formulas and slide layouts with no sign-up.',
    tint: '#f5e7c0',
    subs: [
      topic(
        'S07.1',
        'ROI, TCO & build-vs-buy',
        'Compare SaaS, on-premises and five-year build-or-buy costs across CapEx and OpEx budgets.',
      ),
      topic(
        'S07.2',
        'Cloud & AI cost estimates',
        'Estimate Azure and AI workload costs and check commitment discounts with a FinOps checklist.',
      ),
      topic(
        'S07.3',
        'Pricing & option analysis',
        'Model SaaS pricing tiers, test unit economics and run sensitivity checks on deal options.',
      ),
      topic(
        'S07.4',
        'Executive business cases',
        'Revise executive summaries and package cost models into CFO decks or approval documents.',
      ),
    ],
    steps: [
      {
        heading: 'Enter baseline customer cost inputs',
        text: 'Plug current licensing, infrastructure and staffing figures into the three-year SaaS or five-year platform TCO workbook.',
      },
      {
        heading: 'Test cloud and sensitivity ranges',
        text: 'Run the Azure cost and sensitivity analysis skills to check payback periods under conservative adoption scenarios.',
      },
      {
        heading: 'Package numbers for finance sign-off',
        text: 'Transfer validated payback tables into the CFO approval deck and tighten prose with the executive summary skill.',
      },
    ],
  },
  {
    code: 'S08',
    slug: 'proposal-sow-handoff',
    name: 'Proposal & handoff',
    label: 'Proposal, SOW & handoff',
    title: 'Technical proposal, SOW and delivery handoff templates',
    lead: 'Turn discovery notes into a proposal, a statement of work and a handoff plan with templates from Noumi, an AI workspace for presales teams.',
    metaTitle: 'Proposal & SOW Templates for a 3-Step Handoff | Noumi',
    metaDescription:
      'Download free SOW templates, MSA review skills, RACI workbooks and UAT plans. Preview contract clauses, tabs and handoff fields with no sign-up.',
    tint: '#d8ece5',
    subs: [
      topic(
        'S08.1',
        'Proposals & proof of delivery',
        'Draft proposals from discovery notes alongside reference briefs and acceptance criteria.',
      ),
      topic(
        'S08.2',
        'SOWs & contract redlines',
        'Write implementation SOWs and SaaS SLAs or triage redlines across Word SOWs, NDAs and MSAs.',
      ),
      topic(
        'S08.3',
        'Sales-to-delivery handoff',
        'Brief customer success with technical handoff packs, onboarding plans and kickoff decks.',
      ),
      topic(
        'S08.4',
        'RACI, UAT & go-live',
        'Assign phase owners in a RACI workbook, track UAT sign-off and check Azure or AKS readiness.',
      ),
    ],
    steps: [
      {
        heading: 'Draft the proposal',
        text: 'Use discovery notes to define the proposal scope. Cite only projects cleared for disclosure.',
      },
      {
        heading: 'Define acceptance in the SOW',
        text: 'For each SOW deliverable, name the reviewer, set a due date and define a measurable acceptance test.',
      },
      {
        heading: 'Hand off commitments',
        text: 'Give the delivery team the approved scope, owners and milestones. Flag decisions still awaiting approval.',
      },
    ],
  },
  {
    code: 'S09',
    slug: 'competitive-battlecards',
    name: 'Competitive',
    label: 'Competitive intelligence',
    title: 'Sales battlecard and competitive analysis templates',
    lead: 'Monitor public competitor docs, equip presales and reps with objection battlecards and run weighted bake-off and win-loss reviews on active deals.',
    metaTitle: 'Battlecard & Competitive Analysis Templates — Noumi',
    metaDescription:
      'Download free battlecard playbooks, TCO comparison scorecards and win-loss guides. Preview matrix criteria and AI skill prompts with no sign-up.',
    tint: '#f3dde8',
    subs: [
      topic(
        'S09.1',
        'Competitor tracking',
        'Track changes in competitor pricing and technical docs to build buyer-focused profiles.',
      ),
      topic(
        'S09.2',
        'Battlecards & objection handling',
        'Build field battlecards and an objection playbook for live discovery and demo calls.',
      ),
      topic(
        'S09.3',
        'Feature, pricing & TCO comparisons',
        'Score head-to-head capabilities, demo differentiators and annual TCO in weighted matrices.',
      ),
      topic(
        'S09.4',
        'Win/loss reviews',
        'Guide buyer debrief interviews, review transcripts and log patterns in a win-loss dashboard.',
      ),
    ],
    steps: [
      {
        heading: 'Profile rival docs and pricing',
        text: 'Capture public release notes and pricing updates with the technical profiling skill before updating rep battlecards.',
      },
      {
        heading: 'Score bake-offs on buyer weights',
        text: 'Populate the head-to-head capability, demo differentiation and annual TCO scorecards using criteria from technical discovery.',
      },
      {
        heading: 'Update playbooks from win-loss notes',
        text: 'Run the quarterly win-loss analysis skill on buyer debriefs and refresh the objection library with verified gaps.',
      },
    ],
  },
  {
    code: 'S10',
    slug: 'presales-ops-qbr',
    name: 'Presales ops',
    label: 'Presales ops & QBR',
    title: 'Presales operations, enablement and QBR templates',
    lead: 'Coach active deals, capture Notion and Jira answers, run executive QBRs and score renewal or expansion accounts for presales and post-sale leaders.',
    metaTitle: 'Free Presales Ops, QBR & Renewal Templates — Noumi',
    metaDescription:
      'Download free QBR decks, renewal risk scorecards, whitespace matrices and ops skills. Preview slide structures and workbook tabs with no sign-up.',
    tint: '#e4ecd9',
    subs: [
      topic(
        'S10.1',
        'Team cadence & deal reviews',
        'Run GTM operating reviews, coach active enterprise deals and brief technical escalations.',
      ),
      topic(
        'S10.2',
        'Knowledge base & voice of customer',
        'Log Notion FAQs, search Confluence and Jira records and extract executive customer quotes.',
      ),
      topic(
        'S10.3',
        'QBRs & executive reviews',
        'Assess account health and present adoption or value realization in customer QBR decks.',
      ),
      topic(
        'S10.4',
        'Renewals & expansion',
        'Map account champions, score renewal risk for save playbooks and rank cross-sell whitespace.',
      ),
    ],
    steps: [
      {
        heading: 'Capture field answers and quotes',
        text: 'Extract executive quotes from call transcripts and store recurring technical answers using the Notion FAQ capture skill.',
      },
      {
        heading: 'Prepare data-backed customer QBR decks',
        text: 'Review account health signals with the QBR preparation skill before filling the adoption and value realization deck.',
      },
      {
        heading: 'Score renewal risk and whitespace',
        text: 'Audit stakeholder coverage in the champion workbook, trigger save playbooks for at-risk renewals and map cross-sell targets.',
      },
    ],
  },
]
export const subOf = (code: string) =>
  scenarios.flatMap((sc) => sc.subs).find((x) => x.code === code)

export type SkillEntry =
  | { type: 'folder'; name: string; entries: SkillEntry[] }
  | { type: 'file'; name: string; summary: string; download?: boolean }

export type CompanionExampleItem = {
  row: string
  area: string
  check: string
  severity: 'High' | 'Medium' | 'Low' | string
  status: string
  entry: string
  evidence: string
  owner: string
  nextStep: string
  blockerCriteria?: string[]
}

export type ResourceCompanion = {
  label: string
  file: string
  format: string
  author: string
  sectionTitle: string
  scenario: string
  summary: string
  shareParam?: 'share_link'
  originalLabel?: string
  pillLabels?: [string, string]
  fieldLabels?: {
    entry?: string
    evidence?: string
    owner?: string
    criteria?: string
  }
  bridgePrompt?: string
  bridgeCta?: string
  items: CompanionExampleItem[]
}

type Letter = { to: string; cc?: string; subject: string; body: string }
export type Resource = {
  contextLinks?: { label: string; slug: string }[]
  messages?: { title: string; trigger: string; example: Letter; template: Letter }[]
  emailExample?: { summary: string; workedTitle: string; bridgePrompt: string; bridgeCta: string }
  slug: string
  title: string
  kind: 'template' | 'prompt' | 'skill' | 'guide' | 'example'
  edition?: {
    batch: string
    action: string
    companionAction: string
    published: string
    modified?: string
    audience: string
    lead: string
    limitHeading: string
    purposeHeading?: string
    comparison?: { caption: string; headers: string[]; rows: string[][] }
  }
  format: string
  stage: string
  sub: string
  featured: number
  hero: number
  typeHero?: number
  stageHero?: number
  description: string
  intro: string
  howTitle?: string
  inputs: string[]
  steps: string[]
  example: string
  body: string
  file: string | null
  sheets: string[] | null
  cover: string | null
  coverOrient: 'portrait' | 'landscape'
  previewFormat: string
  previewFile: string
  previewSheet: string | null
  coverAlt: string
  pages: string[]
  pageAlts: string[]
  pageSizes: [number, number][]
  /** Rendered content extent with a safe bottom margin, in source pixels. */
  pageViewHeights?: number[]
  pageFiles?: string[]
  pageLabels?: string[]
  inside: string[]
  limits: string
  faq: { q: string; a: string }[]
  source: { label: string; url: string | null; license: string; by: string; note?: string } | null
  next: [string, string]
  related: string[]
  searchTerms: string
  topic: string
  metaTitle: string
  metaDescription: string
  shareTitle?: string
  shareDescription?: string
  shareParam?: 'share_link'
  share?: string
  companion?: ResourceCompanion
  skill: {
    zip: string
    skillMd?: string
    entry?: string
    instructions?: string
    limit?: string
    resultPaths?: string[]
    outputs: { label: string; format: string; href: string }[]
    files: string[]
    tools: string[]
  } | null
  skillFolder?: { name: string; entries: SkillEntry[] }
}

const proposals = edition as unknown as Resource[]
// Display only. The original catalog, downloads and full-size images are unchanged.
// Each entry records source width, source height and the end of the padded content.
// Fall back to the full height when the source has been resized or has no measurement.
const bounds: Record<string, number[]> = previewBounds
// Use the labels in the worked documents even when the legacy catalog
// describes the check instead of the outcome of the decision.
const workedStatuses: Record<string, Record<string, string>> = {
  'saas-pilot-and-design-partner-agreements': { 'Section 2.2': 'Negotiated' },
  'markdown-architectural-decision-record-template': { 'Option 3': 'Rejected' },
  'owasp-threat-dragon-stride-model-examples': { 'Message Queue': 'Verified' },
  'aws-threat-composer-model-for-a-genai-chatbot': {
    'Threat #35': 'Verified',
    'Threat #34': 'Verified',
    'Threat #37': 'Verified',
  },
}
function exampleFor(item: Resource) {
  const status = workedStatuses[item.slug]
  if (!item.companion || !status) return item.companion
  return {
    ...item.companion,
    items: item.companion.items.map((entry) => ({
      ...entry,
      status: status[entry.row] ?? entry.status,
    })),
  }
}
const catalog = (data as Resource[]).map((item) => ({
  ...item,
  companion: exampleFor(item),
  pageViewHeights: item.pages.map((path, i) => {
    const [width, height] = item.pageSizes[i]
    const measured = bounds[path]
    return measured && measured[0] === width && measured[1] === height ? measured[2] : height
  }),
}))
export const resources = [...catalog, ...proposals]
export const releaseDate = proposals[0].edition!.published
// The catalogue is immutable for a build. Keep its original order, including
// the order within each stage, when returning a fresh list to callers.
const stagesBySlug = new Map(scenarios.map((stage) => [stage.slug, stage]))
const resourcesBySlug = new Map(resources.map((item) => [item.slug, item]))
const resourcesByStage = new Map<string, Resource[]>()
for (const item of resources) {
  const items = resourcesByStage.get(item.stage)
  if (items) items.push(item)
  else resourcesByStage.set(item.stage, [item])
}
export const scenarioFor = (item: { stage: string }) => stagesBySlug.get(item.stage)!
export const scenarioResources = (slug: string) => resourcesByStage.get(slug)?.slice() ?? []
export const scenarioPath = (slug: string) => root + '/' + slug
export const activeScenarios = () => scenarios.filter((entry) => resourcesByStage.has(entry.slug))
export const resourceAuthor = 'Noumi'
export const bySlug = (slug: string) => resourcesBySlug.get(slug)

export const kindLabels: Record<Resource['kind'], string> = {
  example: 'Case study',
  template: 'Template',
  guide: 'Guide',
  prompt: 'Prompt',
  skill: 'AI skill',
}
export const credit = (item: Resource) =>
  item.edition
    ? item.kind === 'skill' && !item.source?.license.startsWith('Method ')
      ? item.source!.by.split(' · Copyright')[0]
      : resourceAuthor
    : item.source?.by || resourceAuthor
export const fileExt = (item: Resource) =>
  item.file ? item.file.split('.').pop()!.toUpperCase() : item.format
export const fileName = (item: Resource) => (item.file ? item.file.split('/').pop()! : item.slug)

export const collection = {
  all: {
    title: 'Free templates, AI skills and guides',
    nav: 'Free Library',
    description:
      'Draft RFP responses, proposals and handoff plans with free resources from Noumi, an AI workspace for presales teams. No sign-up required.',
    path: root,
    kinds: ['template', 'guide', 'prompt', 'skill', 'example'] as Resource['kind'][],
  },
  templates: {
    title: 'Free document templates',
    nav: 'Templates',
    description:
      'Free Excel, Word, PowerPoint, and diagram templates give you editable models, decks, and docs to adapt. Includes practical guides with worked examples.',
    path: root + '/templates',
    kinds: ['template', 'guide'] as Resource['kind'][],
  },
  'ai-skills': {
    title: 'Free AI skills for presales',
    nav: 'AI Skills',
    description:
      'Each free presales AI skill pairs a SKILL.md instruction file with actual worked outputs. Inspect the samples, then run the skill in your assistant.',
    path: root + '/ai-skills',
    kinds: ['skill', 'prompt'] as Resource['kind'][],
  },
}
export type Collection = keyof typeof collection
export const libraryLinks = (Object.keys(collection) as Collection[]).map((key) => ({
  label: collection[key].nav,
  href: collection[key].path,
}))

// Each numbered collection page has its own heading, description and canonical.
// Filter and search combinations are intentionally absent from the sitemap.
const collectionPages = Object.values(collection).flatMap(({ path, kinds }) => {
  const count = resources.filter((item) => kinds.includes(item.kind)).length
  const { pages } = resourcePage(undefined, count)
  return Array.from({ length: pages - 1 }, (_, i) => path + '?page=' + (i + 2))
})

export const resourcePaths = [
  ...collectionPages,
  root,
  collection.templates.path,
  collection['ai-skills'].path,
  ...activeScenarios()
    .filter((entry) => scenarioResources(entry.slug).length > 1)
    .map((entry) => scenarioPath(entry.slug)),
  ...resources.map(({ slug }) => pathFor(slug)),
]
export const resourceLastModified = '2026-12-14'

// Only routes displaying material in this edition share its revision date.
const revisedPaths = new Set([
  ...collectionPages,
  root,
  collection.templates.path,
  collection['ai-skills'].path,
  '/open-source-notices',
  ...proposals.flatMap((item) => [pathFor(item.slug), scenarioPath(item.stage)]),
])
// The December 28 URL and title changes also changed cards on these specific pages.
const pageRevisions = new Map<string, string>([
  ['/resources/demo-storytelling', '2026-12-18'],
  ['/resources/sales-demo-environment-checklist', '2026-12-31'],
  ['/open-source-notices', '2026-12-31'],
  ['/resources/ai-skills?page=4', '2026-12-31'],
  ['/resources/architecture-diagrams', '2026-12-31'],
  ['/resources/business-case-roi', '2026-12-31'],
  ['/resources/proposal-sow-handoff', '2026-12-31'],
  ['/resources/templates?page=5', '2026-12-31'],
  ['/resources?page=10', '2026-12-31'],
  ['/resources?page=4', '2026-12-31'],
  ['/resources?page=8', '2026-12-31'],
  ['/resources?page=9', '2026-12-31'],
  ['/resources', '2026-12-31'],
  ['/resources/ai-skills', '2026-12-31'],
  ['/resources/ai-skills?page=2', '2026-12-31'],
  ['/resources/ai-skills?page=3', '2026-12-31'],
  ['/resources/ai-skills?page=5', '2026-12-31'],
  ['/resources/api-integration-interview-worksheet', '2026-12-31'],
  ['/resources/buyer-review-agenda-for-a-software-proposal', '2026-12-31'],
  ['/resources/commercial-proposal-drafting-from-discovery-notes', '2026-12-31'],
  ['/resources/competitive-battlecard-and-objection-playbook', '2026-12-31'],
  ['/resources/competitive-battlecards', '2026-12-31'],
  ['/resources/custom-development-work-package-estimator', '2026-12-31'],
  ['/resources/customer-reference-and-past-performance-brief', '2026-12-31'],
  ['/resources/deliverable-expectations-and-acceptance-criteria', '2026-12-31'],
  ['/resources/delivery-raci-and-phase-schedule-workbook', '2026-12-31'],
  ['/resources/discovery-qualification', '2026-12-31'],
  ['/resources/enterprise-it-and-cloud-rfp-response-template', '2026-12-31'],
  ['/resources/integration-api-migration', '2026-12-31'],
  ['/resources/it-request-for-quotation-pricing-schedule', '2026-12-31'],
  ['/resources/presales-implementation-handoff', '2026-12-31'],
  ['/resources/presales-ops-qbr', '2026-12-31'],
  ['/resources/proposal-content-audit-register', '2026-12-31'],
  ['/resources/rfp-amendment-acknowledgment-tracker', '2026-12-31'],
  ['/resources/rfp-security-compliance', '2026-12-31'],
  ['/resources/rfp-volume-and-file-checklist', '2026-12-31'],
  ['/resources/software-implementation-kickoff-roadmap-deck', '2026-12-31'],
  ['/resources/software-implementation-statement-of-work', '2026-12-31'],
  ['/resources/templates', '2026-12-31'],
  ['/resources/templates?page=10', '2026-12-31'],
  ['/resources/templates?page=2', '2026-12-31'],
  ['/resources/templates?page=3', '2026-12-31'],
  ['/resources/templates?page=4', '2026-12-31'],
  ['/resources/templates?page=6', '2026-12-31'],
  ['/resources/templates?page=7', '2026-12-31'],
  ['/resources/templates?page=8', '2026-12-31'],
  ['/resources/templates?page=9', '2026-12-31'],
  ['/resources/vendor-ai-security-review-skill', '2026-12-31'],
  ['/resources/weighted-it-vendor-evaluation-scorecard', '2026-12-31'],
  ['/resources?page=11', '2026-12-31'],
  ['/resources?page=12', '2026-12-31'],
  ['/resources?page=13', '2026-12-31'],
  ['/resources?page=14', '2026-12-31'],
  ['/resources?page=15', '2026-12-31'],
  ['/resources?page=2', '2026-12-31'],
  ['/resources?page=3', '2026-12-31'],
  ['/resources?page=5', '2026-12-31'],
  ['/resources?page=6', '2026-12-31'],
  ['/resources?page=7', '2026-12-31'],
])
for (const item of proposals) {
  if (item.edition?.modified) pageRevisions.set(pathFor(item.slug), item.edition.modified)
}
export const libraryModifiedAt = (path: string) =>
  pageRevisions.get(path) ??
  (revisedPaths.has(path) ? releaseDate : (presalesRevisions[path] ?? resourceLastModified))

/* ---------- metadata: one helper so every page gets a specific share image and alt text ---------- */
const LIBRARY_SHARE = '_share/library.jpg'
function withShare(base: Metadata, image: string, alt: string): Metadata {
  const img = { url: url(assetFor(image)), width: 1200, height: 630, alt }
  return {
    ...base,
    openGraph: { ...base.openGraph, images: [img] },
    twitter: { ...base.twitter, card: 'summary_large_image', images: [{ url: img.url, alt }] },
  }
}
const libraryShareAlt =
  'Collage of three presales deliverables showing an executive metrics dashboard, a cloud workflow diagram, and a CFO business case slide deck.'
const collectionMeta: Record<Collection, { title: string; description: string }> = {
  all: {
    title: 'Free Presales Resources for 10 Deal Stages | Noumi',
    description:
      'Browse free presales resources by task. Preview editable templates, AI skills and reference guides for RFPs, technical proposals and delivery handoffs.',
  },
  templates: {
    title: 'Excel, Word and PowerPoint Presales Templates — Noumi',
    description:
      'Get editable workbooks, decks, diagrams and reference guides for ROI, RFP scoring, and architecture. Start from a structured file.',
  },
  'ai-skills': {
    title: 'AI Skills and SKILL.md ZIPs for Presales — Noumi',
    description:
      'Inspect AI skill ZIPs with SKILL.md files and worked examples for discovery, security reviews, and handoff. Reuse structured instructions.',
  },
}

// Indexed by collection and page so the browser and search result describe the visible slice.
const pageMeta: Record<string, { title: string; description: string }> = {
  'ai-skills-5': {
    title: 'Plan Limits and Project Update Skills',
    description:
      'Check the wording of a software plan, compare weekly status updates and review account decisions. Open the sample outputs and local instructions.',
  },
  'templates-10': {
    title: 'Project Reporting and Decision Logs',
    description:
      'Prepare a one-page report, record risks and decisions and write a request for the steering committee. Track assigned licenses by product and plan.',
  },
  'templates-9': {
    title: 'Proposal Forms and Consulting Work Plans',
    description:
      'Choose between consulting and software proposal templates. Check a weekly plan, assign project hours or collect client comments on a draft.',
  },
  'templates-8': {
    title: 'Technical Scope and Proposal Guides',
    description:
      'Draft a software scope, document the limits of a commitment and explain migration risks. Use examples to prepare a technical offer for review.',
  },
  'all-15': {
    title: 'Status Reports and Project Decisions',
    description:
      'Track project issues, record decisions and check changes since last week. Prepare a steering request or verify seat coverage before renewal.',
  },
  'all-14': {
    title: 'Consulting Projects and Market Analysis',
    description:
      'Check workloads and client approvals, compare consulting fee options and read rollout examples. Explore tools for reviewing competing offers.',
  },
  'all-13': {
    title: 'Site Reports and Client Proposals',
    description:
      'Write up a site visit, record installation issues and price a consulting or software offer. Explore acceptance tests and delivery impact guides.',
  },
  'all-2': {
    title: 'Requirements Workshops and Interviews',
    description:
      'Plan a workshop, identify gaps in business rules and compare interview accounts. See how to turn a discussion into a decision and assigned actions.',
  },
  'all-3': {
    title: 'Technical Demos, Trials and Buyer Reviews',
    description:
      'Prepare a technical demo and agree on evidence for a pilot. Compare buyer review agendas, trial criteria and mutual action plans.',
  },
  'all-4': {
    title: 'System Architecture and Cloud Diagrams',
    description:
      'Choose an architecture diagram for a design review. Explore C4 views, editable drawings and cloud deployment examples across AWS and Azure.',
  },
  'all-5': {
    title: 'Network Surveys, Rack Layouts and Cabling',
    description:
      'Inspect a rack, record panel ports and verify cable routes. Use the survey workbook, rack elevation and drawing guides to document the installation.',
  },
  'all-6': {
    title: 'Site Readiness and Integration Checks',
    description:
      'Verify site access, trace a cable or reconcile a sample data import. Find practical checks for problems that can hold up a deployment.',
  },
  'all-7': {
    title: 'Privacy, AI Risk and Security Evidence',
    description:
      'Review subprocessors and security controls, examine AI risk and organize evidence for an RFP with privacy templates and assessment tools.',
  },
  'all-8': {
    title: 'Software RFP Planning and Bid Documents',
    description:
      'Prepare a software RFP, schedule bid reviews and write a cover letter. Find the forms buyers use to clarify questions and disclose conflicts.',
  },
  'all-9': {
    title: 'Vendor Evaluation and Business Cases',
    description:
      'Compare responses, check references and plan a vendor debrief. Explore evaluation examples alongside workbooks for assessing investment costs.',
  },
  'all-10': {
    title: 'Project Costs, Equipment and Service Fees',
    description:
      'Check equipment quantities, compare supplier quotes and estimate consulting expenses. Find examples of how costs change when the scope moves.',
  },
  'all-11': {
    title: 'Service Rates, Work Orders and Handoffs',
    description:
      'Review billable time against a work order, check the applicable rates and see how to document deliverables before handing work to implementation.',
  },
  'all-12': {
    title: 'Technical Offers and Scope Commitments',
    description:
      'Trace delivery promises to the technical scope, explain migration work to the buyer and check a proposal before asking for acceptance.',
  },
  'templates-2': {
    title: 'Pilot Plans and Architecture Drawings',
    description:
      'Agree on pilot success criteria, map system responsibilities and sketch a rack layout. Compare editable drawings, project plans and diagram guides.',
  },
  'templates-3': {
    title: 'Network Site Survey and Installation Forms',
    description:
      'Document ports and fiber splices, check power and camera storage, and record site access. Use the worked sheets to prepare an installation.',
  },
  'templates-4': {
    title: 'IT Procurement and Security Questionnaires',
    description:
      'Prepare an RFQ price schedule, map software requirements and compare vendors. Review sample RFP responses, security evidence and privacy terms.',
  },
  'templates-5': {
    title: 'RFP Schedules, Letters and Review Forms',
    description:
      'Work back from a bid deadline, check requirements and draft a submission letter. Find forms for evaluator disclosures and vendor reference calls.',
  },
  'templates-6': {
    title: 'Evaluation Guides and Cost Workbooks',
    description:
      'Set minimum RFP requirements, prepare evaluator training and request a final offer. Compare cloud costs and review a project investment case.',
  },
  'templates-7': {
    title: 'Cost Estimates and Consulting Rate Cards',
    description:
      'Estimate travel, review a monthly retainer or check a consulting rate. Use spreadsheets to document equipment, service costs and payment terms.',
  },
  'ai-skills-2': {
    title: 'Demo, Pilot and Architecture Skills',
    description:
      'Prepare for technical objections, review a pilot and create an architecture diagram. Inspect each skill’s output before running it in your tools.',
  },
  'ai-skills-3': {
    title: 'Drawing Reviews and Bid Analysis Skills',
    description:
      'Compare network revisions, match survey photos to locations and review vendor answers. Explore tools for finding duplicate bidder questions.',
  },
  'ai-skills-4': {
    title: 'Pricing and Commercial Review Skills',
    description:
      'Normalize equipment quotes and verify consulting charges against a work order. See sample cost comparisons and commercial proposal drafts.',
  },
}

export type LibraryQuery = {
  page?: string | string[]
  q?: string | string[]
  type?: string | string[]
  stage?: string | string[]
}

// Filtered searches keep the collection canonical. Its numbered pages have their own URLs.
export function collectionPath(kind: Collection, params: LibraryQuery) {
  const { path, kinds } = collection[kind]
  if (params.q || params.type || params.stage) return path
  const count = resources.filter((r) => kinds.includes(r.kind)).length
  const { page } = resourcePage(Array.isArray(params.page) ? params.page[0] : params.page, count)
  return page > 1 ? path + '?page=' + page : path
}

export function collectionInfo(kind: Collection, params: LibraryQuery) {
  const pathname = collectionPath(kind, params)
  const page = new URL(pathname, OFFICIAL_SITE_URL).searchParams.get('page')
  const entry = page && pageMeta[kind + '-' + page]
  const meta = collectionMeta[kind]
  return {
    pathname,
    page,
    heading: entry ? entry.title : collection[kind].title,
    title: entry ? entry.title + ' · Page ' + page + ' | Noumi' : meta.title,
    description: entry ? entry.description : meta.description,
  }
}

export const libraryMeta = (kind: Collection, params: LibraryQuery = {}) => {
  const { title, pathname, description } = collectionInfo(kind, params)
  const meta = withShare(
    createOfficialMetadata({ title, description, pathname }),
    LIBRARY_SHARE,
    libraryShareAlt,
  )
  return params.q || params.type || params.stage
    ? { ...meta, robots: { index: false, follow: true } }
    : meta
}
export const resourceMeta = (item: Resource) => {
  const base = withShare(
    createOfficialMetadata({
      title: item.metaTitle,
      description: item.metaDescription,
      pathname: pathFor(item.slug),
    }),
    item.share || LIBRARY_SHARE,
    item.coverAlt,
  )
  if (!item.shareTitle && !item.shareDescription) return base
  return {
    ...base,
    openGraph: {
      ...base.openGraph,
      ...(item.shareTitle ? { title: item.shareTitle } : {}),
      ...(item.shareDescription ? { description: item.shareDescription } : {}),
    },
    twitter: {
      ...base.twitter,
      ...(item.shareTitle ? { title: item.shareTitle } : {}),
      ...(item.shareDescription ? { description: item.shareDescription } : {}),
    },
  }
}

/* ---------- JSON-LD, same shape as the Use Cases Library: page + breadcrumb (+ list or the resource) ---------- */
const url = (p: string) => new URL(p, OFFICIAL_SITE_URL).href
const site = () => ({
  isPartOf: { '@id': url('/') + '#website' },
  publisher: { '@id': url('/') + '#organization' },
  inLanguage: 'en',
})
function crumbs(id: string, items: { name: string; path: string }[]) {
  return {
    '@type': 'BreadcrumbList',
    '@id': id + '#breadcrumb',
    itemListElement: items.map(({ name, path }, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name,
      item: url(path),
    })),
  }
}
const schemaType: Record<Resource['kind'], string> = {
  example: 'DigitalDocument',
  template: 'DigitalDocument',
  guide: 'DigitalDocument',
  prompt: 'CreativeWork',
  skill: 'SoftwareSourceCode',
}
const stageOrder = new Map(scenarios.map((s, i) => [s.slug, i]))
export const orderResources = (items: Resource[]) => {
  // Stable sort preserves the original order within each stage.
  return [...items].sort(
    (a, b) => (stageOrder.get(a.stage) ?? -1) - (stageOrder.get(b.stage) ?? -1),
  )
}
export const typeKey = (item: Resource) => (item.kind === 'prompt' ? 'skill' : item.kind)
// Domain terminology used when buyers describe an outcome rather than a title.
// Keep it out of visible copy, metadata, and exact title / filename matching.
const topics: Record<string, string> = {
  'buyer-win-loss-interview-and-debrief-guide':
    'interview impartial vendor selection buyer chose competing provider decision debrief questions',
  'rfp-bid-no-bid':
    'bid decision qualification evaluate pursue worth pursuing opportunity suitability',
  'interactive-customer-proof-of-concept-portal':
    'portal web pilot customer proof criteria results acceptance',
  'api-capacity-and-responsibility-schedule':
    'api endpoint quota capacity worksheet rate limits requests throughput headroom provider caller hour hourly calls',
  'api-integration-interview-worksheet':
    'discovery api endpoint authorization interview integration systems questionnaire scope access throughput traffic detail owner connector rate limits saturation',
  'architecture-options-and-open-questions-brief':
    'live feed streaming delay latency freshness architecture comparison batch export nightly decision cost choices open documentation',
  'bid-approval-deadline-planner':
    'approval workflow submit signing date latest handoff review business days planner deadline draft handover planning day',
  'bid-disqualifier-review-skill':
    'disqualification ineligible eligibility missing document mandatory evidence bid rejection',
  'bid-review-evidence-checklist':
    'bid gate evidence review missing proof checklist documentation compliance decision government document packet tracker',
  'bid-score-sensitivity-workbook':
    'bid pursuit threshold cutoff sensitivity score close opportunity weight change points',
  'business-benefits-evidence-register':
    'roi hours benefit evidence validate baseline ticket time savings triage same cohort comparison monthly records',
  'business-requirements-crosswalk-for-proposals':
    'proposal requirement trace matrix paragraph business workflow response crosswalk section heading coverage link draft buyer',
  'buyer-review-agenda-for-a-software-proposal':
    'proposal presentation demo review agenda buyer concern timebox half hour minutes plan audience objection walkthrough meeting proof points specific',
  'california-rfi-75001-response-evidence-file':
    'california rfi 75001 response vendor qualification supporting files evidence case',
  'change-quote-approval-form':
    'change quote pricing approval sheet authority connector price sign off threshold delegation contract value after signature signing buyer signer spending authorization limit',
  'ci-job-telemetry-scope-statement':
    'ci telemetry scope job measurements pipeline coverage data collection privacy recorded fields',
  'client-deliverables-and-dependencies-register':
    'client deliverable dependency due date customer responsibility document deadline project register tracker buyer prerequisite freeze scheduling receive recipient access VPN',
  'client-scope-baseline-sign-off-form':
    'governing scope revision client baseline signature signoff confirmed current version project latest draft unsigned change',
  'cloud-gov-annual-pricing-and-service-limits':
    'cloud gov price annual limit plan service fee quota federal platform cost',
  'commercial-offer-by-deliverable':
    'fixed fee implementation pricing scope deliverable acceptance milestone payment inclusion purchase extras offer optional excluded list commercial rerun second run customer quote',
  'commercial-offer-cover-sheet-and-agreement-statement':
    'commercial offer cover sheet tender signature statement price expiration agreement form specific requirement',
  'compound-rfp-requirement-breakdown-skill':
    'compound requirement split criteria atomic clause separate multi part rfp questions migration counts disagreement records assignment assign owner multiple obligations',
  'contract-reference-permission-register':
    'past customer contract reference permission approval contact written reply consent register',
  'custom-development-work-package-estimator':
    'estimate custom development module build qa effort testing split programming hours breakdown cost work hourly rates',
  'customer-onboarding-checklist-skill-for-software-proposals':
    'kickoff checklist onboarding notes sales order handover skill transition customer project preparation prep launch package verification check proposal terms successful setup',
  'discovery-follow-up-question-skill':
    'discovery interview follow ups probe bottleneck second call question ask causes notes findings investigation scans duplicate dispatch observation delay impact report business test hypothesis skill hypotheses',
  'discovery-interview-conflict-analysis-skill':
    'discovery interview disagreement conflict finance sole release approval order owner stakeholder decision corroboration competing explanation workflow count repeat people claim',
  'discovery-meeting-confirmation-record':
    'discovery call minutes agreed decision buyer open item confirmation record blank next action outcome confirm word form approved notes resolve settle conflict recollection tracking',
  'editable-technical-proposal-for-a-software-feature':
    'feature request proposal change csv catalog import acceptance test upload duplicates behavior editable scope fill',
  'software-pilot-approval-brief':
    'funding approval pilot brief memo blank investment budget decision sponsor business case paper editable sign off presentation present software',
  'executive-summary-evidence-planner':
    'lead benefit outcome bid executive summary evidence planner priority proof opening claim evaluator score weak savings points metric comparable space page',
  'federal-rfp-requirement-extraction-skill':
    'federal requirement compliance clauses extraction rfp instruction solicitation task matrix evaluation weights published total location response link',
  'final-bid-signature-and-version-checklist':
    'final bid version release signature checklist authority signatory attachment current file sign signed pricing replacement tracker order addendum updated outdated',
  'gitlab-audit-event-streaming-migration-proposal':
    'audit event streaming fallback migration gitlab nats live traffic rollout message queue delay cohort phase group moving expansion check',
  'gitlab-decision-to-index-code-on-demand':
    'code storage indexing gitlab on demand first use repository semantic search cost tradeoff trigger',
  'hourly-technical-services-statement-of-work':
    'hourly billing technical services sow cap scope hours rates time materials approvals engineering testing allowance labor staffing separate development',
  'how-to-allocate-technical-proposal-pages-by-score':
    'allocation redistribute capped section allowances bid writing page limits budget guide plan score scored points technical outline spare split cap design',
  'how-to-check-a-software-quote-against-delivery-costs':
    'costs budget margin delivery price software implementation quote viability hours profitability fee break even project',
  'how-to-close-final-proposal-review-comments':
    'final edits comments release another check proposal review close corrections responses resolution redline evidence draft wording version',
  'how-to-decide-whether-to-wait-for-bid-evidence':
    'bid hold pending evidence wait proof due release deadline documentation escalation guide decision pdf internal submission compliance cutoff document final check certificate delivery receipt governing hand',
  'how-to-document-software-team-remobilization-costs':
    'bring back mobilize redeploy restart cost team remobilization project interruption delay idle days resumption staffing bill engineers crew return',
  'how-to-escalate-an-overdue-bid-approval':
    'overdue bid approval escalation reviewer reminder late signoff owner deadline backup transfer pricing request shift price case',
  'how-to-establish-a-baseline-for-processing-time':
    'baseline process duration elapsed working time observations median sample handling delays volume order week combining',
  'how-to-explain-an-abnormally-low-software-bid':
    'abnormally low price explanation bid evidence clarification justification offer costs procurement double subtract savings',
  'how-to-explain-migration-risk-in-an-implementation-proposal':
    'migration cutover switch timing conditional dates rollback readiness risk transition conditions plan go live document reconciliation safe rows copy counts',
  'how-to-repair-a-six-volume-bid-package':
    'repair six volume bid packaging missing files submission separate names exhibits sequence rfp package correction exercise',
  'how-to-respond-to-a-late-client-deliverable':
    'environment outage delay responsibility customer late client deliverable attribution blocked downtime down data due schedule movement support evidence project delays duplication count twice overlap',
  'how-to-retire-and-replace-an-approved-rfp-answer':
    'retire replace approved rfp response library outdated answer replacement evidence approval date wording reuse writers',
  'how-to-rewrite-a-low-scoring-rfp-answer':
    'rfp rewrite scoring rubric improve weak answer low rating evidence evaluation guide score faster support reply assurance promise vague replacement',
  'how-to-rewrite-a-software-proposal-summary-for-an-executive':
    'funding decision summary rewrite executive opening lead feature list business request proposal management budget director first revision',
  'how-to-split-a-service-commitment-across-proposal-volumes':
    'service commitment responsibility statement volume technical commercial separate split offer trace file proposal explain',
  'how-to-state-and-test-migration-pricing-assumptions':
    'migration volume limit threshold assumptions test pricing condition boundary overage cap scope',
  'how-to-trace-a-change-through-an-order-workflow':
    'order workflow change impact test dependencies roles systems fulfillment invoice billing process owners review before implementation timeout warehouse retries assumption retry confirmation receipt',
  'how-to-turn-deployment-scope-into-a-statement-of-work':
    'deployment acceptance sow delivery evidence go live statement work approval checklist training inclusion unspecified buyer file release upload',
  'how-to-verify-a-saas-availability-promise':
    'monthly availability promise sla hit uptime outages overlap minutes downtime verification percentage',
  'how-to-verify-customer-outcome-claims':
    'savings outcome validation customer claims faster tickets labor cost evidence productivity reductions naming permission story pilot result edit submission example verification performance',
  'how-to-verify-peak-load-in-a-discovery-call':
    'load test peak discovery traffic concurrent volume verification capacity interview average maximum response sizing defensible performance',
  'how-to-write-a-technical-proposal-from-a-buyer-request':
    'technical proposal approval workflow email request change writing outline testable buyer decision expense reimbursement reminder approvals propose verify success requirement feature requested response plan',
  'how-to-write-testable-integration-exclusions':
    'integration exclusion scope boundary api interface test import ownership unsupported conditions request addition data source corrected reload',
  'implementation-assumptions-log':
    'implementation assumption register migration plan validate dependency evidence owner conversion milestone planning validation tooling capacity import rows contingency backup',
  'implementation-milestone-acceptance-tracker':
    'implementation testing buyer signoff acceptance approval milestone tracker handover register sign off validation evidence resubmit',
  'implementation-schedule-change-calculator':
    'contract duration extension schedule signed adjustment length total days revised implementation',
  'implementation-service-tier-calculator':
    'implementation package tier cost overtime surcharge included hours compare cheaper basic option',
  'joint-bid-workshare-and-agreement-check':
    'joint bid lead majority work share allocation partner agreement consortium percentage signed',
  'legacy-data-retention-and-disposal-register':
    'legacy data retention disposal deletion deadline record approval migration evidence exceptions authorize ownership authorization dispose hold copies archived',
  'managed-service-coverage-and-credit-schedule':
    'managed service credits uptime shortfall coverage availability compensation owed percentage fee support hours remedy escalation terms attachment',
  'medcheck-technical-bid-and-evidence-index':
    'medcheck prototype team testing technical response documentation index evidence bid exhibits completed federal offer',
  'milestone-payments-and-retention-calculator':
    'retained share milestone payment withheld release retention invoice hold back certificate acceptance billing bill withholding accepted fees payments',
  'optional-maintenance-quote-calculator':
    'maintenance renewal coverage option annual support discount fee price recurring quote patches build included costs',
  'past-performance-reference-screening-skill':
    'recent similar comparable contract past performance relevance reference years screening referee project selection verification migration bid reconcile',
  'prior-offer-claim-review-skill':
    'reuse previous proposal offer claim old evidence update scope approval validity bid schedule permission period date window clearance past screening extract customer',
  'product-evidence-skill-for-rfp-answers':
    'rfp product claims source reference answer citation approved evidence skill page documentation docs admin export support',
  'proposal-acceptance-criteria-skill':
    'import criteria draft acceptance test agent skill boundary invalid rows scenarios expected behavior promise team engineering upload cases validation pass fail audit attempt',
  'proposal-commitment-comparison-skill':
    'deleted missing services promises revisions v1 v2 comparison proposal contracts changed commitments promise original change versions clause heading match move duty reporting response',
  'proposal-commitment-consistency-review-skill':
    'volume conflict proposal commitment cross reference consistency service coverage price term promise approval response window shorter',
  'proposal-content-audit-register':
    'proposal content audit stale claims expire retire review library evidence replacement files old reusable asset spreadsheet',
  'prorated-seat-add-on-calculator':
    'prorated seats addition midway term license remaining days incremental charges cost bill partial month licenses',
  'requirement-acceptance-and-exception-register':
    'exception acceptance verification waiver approval requirement decision unmet impact waived retest date',
  'requirements-revision-log':
    'log change original requirement revision renumber tracking version edits superseded source tracker edit excel revised match list repricing buyer scope',
  'rfp-amendment-acknowledgment-tracker':
    'rfp addendum amendment acknowledgment acknowledgement sheet version receipt tender submission register replacement deadline offer followup missing proof schedule due',
  'rfp-draft-coverage-review-skill':
    'draft rfp coverage omissions unanswered sections review compliance gaps incomplete clause answer complete part every clauses response owner backup restore return feedback',
  'rfp-exceptions-and-impact-register':
    'rfp exceptions migration window alternative different schedule deviation compliance impact register bid approval requested terms departure',
  'rfp-product-capability-gap-matrix':
    'out of box product feature gap setup configuration customization new code rfp requirement capability fit compatibility roadmap item promise build meet custom flag',
  'rfp-response-and-exhibit-index':
    'pdf export response exhibit index references page clause numbering attachment navigation',
  'rfp-volume-and-file-checklist':
    'rfp technical price submission file checklist separate volumes packaging attachments financial bid pdf naming correct',
  'rfq-price-schedule-by-buyer-line':
    'rfq buyer line price schedule unit quantity lot comparison charge currency setup base quote pricing',
  'security-answer-approval-register':
    'approved revision cleared security wording text reuse register version sheets answer evidence expiration reusable release response approval tracker library questionnaire',
  'security-questionnaire-evidence-check-skill':
    'security certificate service coverage vendor questionnaire audit assurance supplied scope name expiry cloud provider compliance document region screen',
  'service-boundary-design-comparison-skill':
    'api service compatibility change notifications alerts callers breaking order boundaries design options',
  'shared-authentication-platform-performance-work-statement':
    'authentication shared platform pws government performance work statement identity service handover clause separate submissions lead schedule provisions clarify transition submission',
  'signed-commitment-handover-register':
    'signed promise commitment handover agreement owner delivery contract register inherited obligation weekend coverage transfer takeover terms assignment',
  'software-change-request-impact-skill':
    'software change request extra integration testing effort impact estimate scope dependencies retest promise test date capacity',
  'software-discount-approval-request-skill':
    'software subscription price annual discount reduction margin concession revenue approval deal desk',
  'software-implementation-scope-attachment':
    'software scope work unit module attachment define included functionality description deliverable master agreement implementation',
  'software-performance-requirements-worksheet':
    'performance targets throughput load latency time requirement percentile conditions measurement search simulation test user fast response testable',
  'software-reseller-rfp-response-training-case':
    'reseller seats offer software license bid rfp product quantity response authorized discount',
  'software-subscription-offer-and-renewal-schedule':
    'renewal saas software seats subscription cost billing notice deadline term agreement total annual',
  'software-upgrade-business-case-and-funding-request':
    'upgrade design funding estimates technology modernization business case sponsor approval',
  'solution-architecture-evidence-skill':
    'architecture data flow systems ai assistant read trace solution implementation brd evidence design requirement skill agent package document grounding buyer records',
  'technical-commitment-review-checklist':
    'engineering promise feasibility throughput lab technical sign off commitment review evidence dependency',
  'technical-proposal-decision-summary-skill':
    'management decision request deployment technical plan summary executive recommendation approval skill crew staffing constraints present approver',
  'technical-proposal-evidence-review-checklist':
    'technical proposal evidence quality rollout claims proof readiness bid evaluation support dependency implementation plan buyer coverage',
  'technical-proposal-page-budget':
    'technical bid page budget count section allowance proposal limit excess caps oversized overrun flags draft shortening sections',
  'technical-scope-and-price-reconciliation-workbook':
    'reconciliation sheet commercial charges technical pricing mismatch outside omitted deliverable offer volume cost reconcile base option price compare list scope quote',
  'technical-scope-drafting-skill-for-discovery-notes':
    'discovery scoped appendix pilot proposal offline agent instruction boundary technical scope interview notes documentation record package manual controller work description turning',
  'trial-readiness-checklist-for-technical-discovery':
    'trial start readiness test environment access account dependencies onboarding date owner evidence prerequisite booking schedule kickoff',
  'usds-project-delivery-and-handoff-record':
    'usds transition government project delivery handoff decision engineering ownership outcomes visa status check attribution',
  'word-rfp-answer-sheet':
    'rfp tender answer length word document editable question number unused words long allowance response buyer form order shorten owner preserve ordering fill answers limit',
  'workflow-scope-checklist':
    'workflow scope business process trigger steps roles approvals outputs exceptions boundary module corrections assignment responsibility fixes id order posted',
}

const searchRows = new Map<
  string,
  {
    slug: string
    title: string
    stage: string
    type: string
    section: string
    haystack: string
    extra: string
    topics: string
    formats: string
  }
>()

export function searchRow(item: Resource) {
  const cached = searchRows.get(item.slug)
  if (cached) return cached
  const haystack = resourceIndex([
    item.title,
    item.metaTitle,
    item.slug,
    item.description,
    item.topic,
    item.howTitle,
    'example',
    scenarioFor(item).label,
    subOf(item.sub)?.name,
    kindLabels[item.kind],
    credit(item),
    fileExt(item),
    fileFormat(item.format).name,
    item.previewFormat,
    item.searchTerms,
    ...item.inputs,
  ])

  const extra = articleTerms(
    [
      item.edition?.purposeHeading,
      item.edition?.limitHeading,
      item.edition?.lead,
      item.intro,
      item.limits,
      item.companion?.summary,
      ...item.steps,
      ...item.faq.flatMap((entry) => [entry.q, entry.a]),
    ].join(' '),
    haystack,
  )
  const files = [
    item.file,
    item.companion?.file,
    item.skill?.zip,
    ...(item.skill?.outputs.map((output) => output.href) ?? []),
    ...(supplementFor(item.slug)?.files?.map((file) => file.path) ?? []),
  ]
  const formats = new Set(
    files.filter(Boolean).map((file) => file!.split(/[?#]/)[0].split('.').pop()!.toLowerCase()),
  )
  const row = {
    formats: ' ' + [...formats].join(' ') + ' ',
    slug: item.slug,
    title: item.title,
    stage: item.stage,
    type: typeKey(item),
    section: item.sub,
    haystack,
    extra,
    topics: topics[item.slug] || '',
  }
  searchRows.set(item.slug, row)
  return row
}

const first = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value)
export function stageLinks(preset: string) {
  return activeScenarios().filter((sc) =>
    scenarioResources(sc.slug).some((item) => matchesResourceType(typeKey(item), preset)),
  )
}

function displayedList(params: LibraryQuery, preset = '', stage?: Scenario) {
  const raw = first(params.type)
  const type = raw && ['template', 'skill', 'example', 'guide'].includes(raw) ? raw : preset
  const terms = resourceTerms(first(params.q) ?? '')
  const filtered = terms.length > 0 || type !== preset
  if (stage && !filtered) {
    const items = scenarioResources(stage.slug)
    return stage.subs.flatMap((sub) => items.filter((item) => item.sub === sub.code))
  }
  const sorted = orderResources(resources)
  const matches = rankResources(sorted.map(searchRow), terms, type).filter(
    (item) => !stage || item.stage === stage.slug,
  )
  const { start, end } = resourcePage(first(params.page), matches.length)
  return matches.slice(start, end)
}

// Keep the server's identity, stage names, and crawl policy in one place.
// The visible cards supply the ItemList, including after a local search.
const defaultRobots = ['local', 'staging'].includes(process.env.NEXT_PUBLIC_APP_ENV || '')
  ? 'noindex, nofollow'
  : 'index, follow'

export function listingContext(kind: Collection, params: LibraryQuery) {
  const page = collection[kind]
  const preset = kind === 'templates' ? 'template' : kind === 'ai-skills' ? 'skill' : ''
  const info = collectionInfo(kind, params)
  const base = collectionInfo(kind, {})
  const trail = [
    { name: 'Home', path: '/' },
    { name: 'Free Library', path: root },
  ]
  if (kind !== 'all') trail.push({ name: page.nav, path: page.path })
  return {
    base: { ...base, canonical: url(base.pathname) },
    numbered: info.page ? { ...info, canonical: url(info.pathname) } : null,
    robots: defaultRobots,
    entities: SITE_ENTITIES,
    site: site(),
    image: url(assetFor(LIBRARY_SHARE)),
    trail: crumbs('', trail).itemListElement,
    stages: stageLinks(preset).map((group) => ({
      name: group.label,
      url: url(scenarioPath(group.slug)),
    })),
  }
}

export function listingSchema(kind: Collection, params: LibraryQuery) {
  const context = listingContext(kind, params)
  const preset = kind === 'templates' ? 'template' : kind === 'ai-skills' ? 'skill' : ''
  const selected = first(params.type)
  const home =
    !resourceTerms(first(params.q) ?? '').length &&
    (!selected || selected === preset) &&
    resourcePage(first(params.page), resources.length).page === 1
  return listingGraph(
    context,
    context.numbered ?? context.base,
    home,
    displayedList(params, preset),
  )
}

// A reference to a method is not a licence for Noumi's downloadable example.
function sourceMetadata(item: Resource) {
  const source = item.source
  if (!source) return {}
  const work = {
    '@type': 'CreativeWork',
    name: source.label,
    ...(source.url ? { url: source.url } : {}),
    creditText: source.by,
    usageInfo: source.license,
  }
  if (source.license.startsWith('Method ')) return { citation: work }
  const licence = { '@type': 'CreativeWork', name: source.license }
  if (!item.edition || item.kind === 'skill') return { isBasedOn: work, license: licence }
  return {
    isBasedOn: work,
    ...(source.note?.includes('Noumi licenses this adaptation') ? { license: licence } : {}),
  }
}

export function detailSchema(item: Resource) {
  const dealDesk = item.slug === 'deal-desk-approval-request-template'
  const hideModifiedDate =
    dealDesk ||
    item.slug === 'it-request-for-quotation-pricing-schedule' ||
    item.slug === 'rfp-bid-no-bid'
  const modifiedDate = hideModifiedDate
    ? {}
    : { dateModified: libraryModifiedAt(pathFor(item.slug)) }
  const id = url(pathFor(item.slug))
  const scenario = scenarioFor(item)
  const download = item.skill?.zip || item.file
  const attachments = supplementFor(item.slug)?.files ?? []
  const pageParts: { '@id': string }[] = []
  if (item.companion) pageParts.push({ '@id': id + '#worked-example' })
  if (item.steps.length) pageParts.push({ '@id': id + '#fl-how' })
  if (item.faq.length) pageParts.push({ '@id': id + '#fl-faq' })
  const companionExt = item.companion ? item.companion.file.split('.').pop()! : ''
  return {
    '@context': 'https://schema.org',
    '@graph': [
      ...SITE_ENTITIES,
      {
        '@type': 'WebPage',
        '@id': id + '#webpage',
        url: id,
        name: item.title,
        description: item.metaDescription,
        ...site(),
        ...(item.share
          ? { primaryImageOfPage: { '@type': 'ImageObject', url: url(assetFor(item.share)) } }
          : {}),
        ...(pageParts.length ? { hasPart: pageParts.length === 1 ? pageParts[0] : pageParts } : {}),
        speakable: {
          '@type': 'SpeakableSpecification',
          cssSelector: [
            'h1',
            '.fl-lead',
            'section[aria-labelledby="fl-what"] > p',
            ...(dealDesk
              ? ['#worked-example > p']
              : item.companion
                ? ['section[aria-labelledby="fl-worked-example"] > p']
                : ['section[aria-labelledby="fl-limits"] > p']),
          ],
        },
        breadcrumb: { '@id': id + '#breadcrumb' },
        mainEntity: { '@id': id + '#resource' },
        ...modifiedDate,
      },
      crumbs(id, [
        { name: 'Free Library', path: root },
        { name: scenario.label, path: scenarioPath(scenario.slug) },
        { name: item.title, path: pathFor(item.slug) },
      ]),
      {
        '@type': schemaType[item.kind],
        '@id': id + '#resource',
        name: item.title,
        description: item.edition?.lead ?? item.description,
        url: id,
        inLanguage: 'en',
        ...(item.shareTitle ? { alternateName: item.shareTitle } : {}),
        mainEntityOfPage: { '@id': id + '#webpage' },
        isPartOf: { '@id': url(scenarioPath(scenario.slug)) + '#webpage' },
        isAccessibleForFree: true,
        about: item.topic,
        ...modifiedDate,
        keywords: item.edition
          ? [item.topic, kindLabels[item.kind], scenario.label]
          : item.searchTerms,
        learningResourceType:
          item.kind === 'example'
            ? 'Case study'
            : item.kind === 'skill'
              ? 'AI Skill'
              : item.kind === 'guide'
                ? 'Reference Guide'
                : 'Template',
        audience: {
          '@type': 'Audience',
          audienceType:
            item.edition?.audience ??
            'Solutions Engineers, Presales Architects, Cloud and Security Teams',
        },
        ...(item.cover ? { image: url(assetFor(item.cover)) } : {}),
        author: { '@type': 'Organization', name: credit(item) },
        ...sourceMetadata(item),
        ...(item.kind === 'skill' ? { programmingLanguage: 'Markdown' } : {}),
        ...(download
          ? {
              encoding: {
                '@type': 'MediaObject',
                name: download.split('/').pop(),
                contentUrl: url(assetFor(download)),
                encodingFormat: fileFormat(download.split('.').pop()!).mime,
              },
            }
          : {}),
        ...(attachments.length
          ? {
              hasPart: [
                ...(item.companion ? [{ '@id': id + '#worked-example' }] : []),
                ...attachments.map((file) => ({
                  '@type': 'MediaObject',
                  name: file.path.split('/').pop(),
                  description: file.summary,
                  contentUrl: url(assetFor(file.path)),
                  encodingFormat: fileFormat(file.format).mime,
                })),
              ],
            }
          : item.companion
            ? { hasPart: { '@id': id + '#worked-example' } }
            : {}),
        ...(item.messages
          ? {
              hasPart: item.messages.map((message) => ({
                '@type': 'CreativeWork',
                name: message.title,
                description: message.trigger,
                text: message.example.subject + '\n' + message.example.body,
              })),
            }
          : {}),
      },
      ...(item.companion
        ? [
            {
              '@type': 'DigitalDocument',
              '@id': id + '#worked-example',
              name: item.companion.sectionTitle,
              description: item.companion.summary,
              url: id + (dealDesk ? '#worked-example' : '#fl-worked-example'),
              inLanguage: 'en',
              isAccessibleForFree: true,
              isBasedOn: { '@id': id + '#resource' },
              author: { '@type': 'Organization', name: item.companion.author },
              encoding: {
                '@type': 'MediaObject',
                name: item.companion.file.split('/').pop(),
                contentUrl: url(assetFor(item.companion.file)),
                encodingFormat: fileFormat(companionExt).mime,
              },
            },
          ]
        : []),
      ...(item.steps.length
        ? [
            {
              '@type': 'HowTo',
              '@id': id + '#fl-how',
              name: item.howTitle || 'How to use ' + item.topic,
              description: item.intro,
              isPartOf: { '@id': id + '#webpage' },
              ...(item.inputs.length
                ? { supply: item.inputs.map((name) => ({ '@type': 'HowToSupply', name })) }
                : {}),
              step: item.steps.map((text, index) => ({
                '@type': 'HowToStep',
                position: index + 1,
                name: 'Step ' + (index + 1),
                text,
              })),
            },
          ]
        : []),
      ...(item.faq.length
        ? [
            {
              '@type': 'FAQPage',
              '@id': id + '#fl-faq',
              isPartOf: { '@id': id + '#webpage' },
              mainEntity: item.faq.map((f) => ({
                '@type': 'Question',
                name: f.q,
                acceptedAnswer: { '@type': 'Answer', text: f.a },
              })),
            },
          ]
        : []),
    ],
  }
}
export const scenarioMeta = (scenario: Scenario, params: LibraryQuery = {}) => {
  const list = scenarioResources(scenario.slug)
  const lead = list.find((r) => r.stageHero === 2) || list.find((r) => r.share)
  const base = withShare(
    createOfficialMetadata({
      title: scenario.metaTitle,
      description: scenario.metaDescription,
      pathname: scenarioPath(scenario.slug),
    }),
    lead?.share || LIBRARY_SHARE,
    lead?.coverAlt || libraryShareAlt,
  )
  // A stage with a single resource is a thin page: keep it reachable but out of the index.
  return list.length > 1 && !params.type && !params.q && !params.page && !params.stage
    ? base
    : { ...base, robots: { index: false, follow: true } }
}
export function scenarioContext(scenario: Scenario, items: Resource[]): ListingContext {
  const pathname = scenarioPath(scenario.slug)
  const image =
    items.find((item) => item.stageHero === 2)?.share ||
    items.find((item) => item.share)?.share ||
    LIBRARY_SHARE
  return {
    base: {
      title: scenario.metaTitle,
      heading: scenario.title,
      description: scenario.metaDescription,
      canonical: url(pathname),
      pathname,
      page: null,
    },
    numbered: null,
    robots: items.length > 1 ? defaultRobots : 'noindex, follow',
    entities: SITE_ENTITIES,
    site: site(),
    image: url(assetFor(image)),
    trail: crumbs('', [
      { name: 'Home', path: '/' },
      { name: 'Free Library', path: root },
      { name: scenario.label, path: pathname },
    ]).itemListElement,
    stages: [],
  }
}

export function scenarioSchema(scenario: Scenario, items: Resource[], params: LibraryQuery) {
  const context = scenarioContext(scenario, items)
  return listingGraph(context, context.base, false, displayedList(params, '', scenario))
}

export function noticesSchema(items: Resource[]) {
  const id = url('/open-source-notices')
  return {
    '@context': 'https://schema.org',
    '@graph': [
      ...SITE_ENTITIES,
      {
        '@type': 'CollectionPage',
        '@id': id + '#webpage',
        url: id,
        name: 'Open source notices',
        ...site(),
        breadcrumb: { '@id': id + '#breadcrumb' },
        mainEntity: { '@id': id + '#resources' },
      },
      crumbs(id, [
        { name: 'Free Library', path: root },
        { name: 'Notices', path: '/open-source-notices' },
      ]),
      {
        '@type': 'ItemList',
        '@id': id + '#resources',
        numberOfItems: items.length,
        itemListElement: items.map((item, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: item.title,
          url: url(pathFor(item.slug)),
        })),
      },
    ],
  }
}
