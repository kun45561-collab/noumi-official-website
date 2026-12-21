import { presalesRevisions } from './presales-revisions'
import { SITE_ENTITIES } from './json-ld'
import data from './free-library-catalog.json'
import type { Metadata } from 'next'
import { createOfficialMetadata, OFFICIAL_SITE_URL } from './official-site'

import { assetFor, pathFor, root } from './free-library-paths'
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
    code: 'S01', slug: 'discovery-qualification', name: 'Discovery', label: 'Discovery & qualification',
    title: 'Free presales discovery and MEDDPICC qualification skills',
    lead: 'Solutions engineers turn call notes and account filings into stakeholder maps and MEDDPICC scorecards so active deals earn engineering time.',
    metaTitle: 'Discovery Call & Deal Qualification Templates — Noumi',
    metaDescription: 'Use free account briefs, stakeholder mapping skills and MEDDPICC scorecards with no sign-up. Check sample deal audits to verify depth.',
    tint: '#f1e4c9',
    subs: [
      topic('S01.1', 'Account research', 'Compile first-call briefs, Notion technical syntheses and codebase graphs from public docs.'),
      topic('S01.2', 'Discovery calls & follow-up', 'Structure call preparation briefs and extract summaries or follow-up tasks from Notion notes.'),
      topic('S01.3', 'Stakeholders & account planning', 'Run stakeholder mapping and account planning skills to chart economic buyers and committees.'),
      topic('S01.4', 'Deal qualification', 'Audit active opportunities with MEDDPICC scorecards and pipeline risk review skills.'),
    ],
    steps: [
      { heading: 'Assemble the account brief', text: 'Feed public filings and technical docs into the research brief before your opening discovery meeting.' },
      { heading: 'Extract tasks from meeting notes', text: 'Pass raw Notion meeting notes through the summary skill to draft buyer follow-ups and stakeholder maps.' },
      { heading: 'Grade deal gaps against MEDDPICC', text: 'Compare sample MEDDPICC audits against your opportunity notes to flag missing buyer evidence early.' },
    ],
  },
  {
    code: 'S02', slug: 'demo-storytelling', name: 'Demo', label: 'Demo & prototypes',
    title: 'Free presales demo storyboards, decks and prototype skills',
    lead: 'Presales engineers turn buyer workflows into demo storyboards, HTML prototypes and executive one-pagers that answer technical scrutiny.',
    metaTitle: 'Demo Storyboard Decks & HTML Prototype Skills — Noumi',
    metaDescription: 'Open free Slidev demo skills, journey storyboards and HTML prototype skills with no sign-up. Preview sample decks to check the layout.',
    tint: '#f4dcd6',
    subs: [
      topic('S02.1', 'Demo storylines & executive decks', 'Draft workflow storyboards, Slidev talks and executive value decks from discovery findings.'),
      topic('S02.2', 'Interactive prototypes & dashboards', 'Create clickable HTML prototypes, executive dashboards and PoC portals with interface skills.'),
      topic('S02.3', 'Objection handling & follow-up', 'Prepare technical objection responses and concise executive one-pagers for internal champions.'),
    ],
    steps: [
      { heading: 'Map the customer workflow storyboard', text: 'Outline the buyer journey and value opening deck before configuring your live product screens.' },
      { heading: 'Assemble an interactive HTML prototype', text: 'Run the prototype or dashboard skill on sample buyer data after reviewing the rendered example output.' },
      { heading: 'Send a post-demo executive summary', text: 'Use the objection and one-pager skills to document technical answers for stakeholders outside the meeting.' },
    ],
  },
  {
    code: 'S03', slug: 'poc-pov', name: 'PoC', label: 'PoC & mutual plans',
    title: 'Free PoC charters, POV plans and mutual action plan trackers',
    lead: 'Solutions teams convert target go-live dates and test cases into PoC charters, mutual action plans and executive readouts that prevent pilot drift.',
    metaTitle: 'PoC Charter, Success Criteria & MAP Checklists — Noumi',
    metaDescription: 'Access free PoC charters, MAP trackers, n8n patterns and Azure checklists with no sign-up. Review sample memos to see pass thresholds.',
    tint: '#dde9d2',
    subs: [
      topic('S03.1', 'PoC charters & success criteria', 'Define test plans, go/no-go memos and SaaS pilot agreements before engineering work begins.'),
      topic('S03.2', 'Mutual action plans', 'Build multi-workstream close timelines backward from the customer target launch date.'),
      topic('S03.3', 'PoC builds & readiness reviews', 'Apply MCP designs, n8n RAG patterns and Azure checklists to verify technical pilot builds.'),
      topic('S03.4', 'Risk tracking & readouts', 'Maintain risk registers, deal exit reviews and executive readouts during the evaluation.'),
    ],
    steps: [
      { heading: 'Draft the PoC charter early', text: 'Adapt the charter and test plan to fix scope boundaries with buyer stakeholders before deployment.' },
      { heading: 'Sequence workstreams from launch dates', text: 'Enter legal, security and integration milestones into the mutual action plan tracker with named owners.' },
      { heading: 'Deliver the executive pilot readout', text: 'Compile test outcomes and risk mitigations into the readout memo for the commercial sign-off meeting.' },
    ],
  },
  {
    code: 'S04', slug: 'architecture-diagrams', name: 'Architecture', label: 'Architecture & diagrams',
    title: 'Free architecture diagram skills and reference architectures',
    lead: 'Solutions architects turn system specs into Draw.io topologies, C4 code diagrams, ADRs and STRIDE threat models ready for customer InfoSec review.',
    metaTitle: 'Solution Architecture Diagrams & C4 Templates — Noumi',
    metaDescription: 'Use free Draw.io skills, Mermaid C4 templates, RAG blueprints and STRIDE models with no sign-up. Inspect sample SVGs to check detail.',
    tint: '#d7e5f2',
    subs: [
      topic('S04.1', 'Architecture diagrams with AI', 'Produce Draw.io files, SVG flows, HTML visuals and Excalidraw canvases from system notes.'),
      topic('S04.2', 'Diagrams as code & ADRs', 'Maintain PlantUML C4 templates, Mermaid diagrams, YAML recipes and Markdown ADR records.'),
      topic('S04.3', 'Icon libraries', 'Standardize technical topologies with Kubernetes Visio stencils and Excalidraw pattern sets.'),
      topic('S04.4', 'AI, RAG & cloud reference architectures', 'Adapt AWS private VPC GenAI designs, Azure RAG blueprints and Google Cloud review skills.'),
      topic('S04.5', 'Threat modelling & security reviews', 'Run OWASP Threat Dragon STRIDE examples, AWS Threat Composer models and Azure checklists.'),
    ],
    steps: [
      { heading: 'Pick a matching cloud blueprint', text: 'Select an AWS, Azure or Google Cloud reference file that matches the customer hosting boundary.' },
      { heading: 'Render topologies from plain text', text: 'Generate editable Draw.io, Mermaid or PlantUML diagrams and log key trade-offs inside a Markdown ADR.' },
      { heading: 'Check threats before security review', text: 'Walk data flows against the STRIDE examples and landing zone checklists ahead of InfoSec meetings.' },
    ],
  },
  {
    code: 'S05', slug: 'integration-api-migration', name: 'Integration', label: 'Integration & migration',
    title: 'Free API integration, SSO and data migration checklists',
    lead: 'Presales engineers document Microsoft Entra SSO, API specs, ETL rules and cutover checklists from customer schemas so handoffs hold up at launch.',
    metaTitle: 'API Integration, Data Mapping & Cutover Guides — Noumi',
    metaDescription: 'Open free API spec templates, Entra SCIM guides, ETL rules and cutover checklists with no sign-up. Inspect previews to verify gate detail.',
    tint: '#e2e4f6',
    subs: [
      topic('S05.1', 'SSO, SCIM & API gateways', 'Specify external API interfaces, Azure API Management gateways and Entra SSO or SCIM setups.'),
      topic('S05.2', 'Data mapping & integration topology', 'Document source-to-target ETL rules alongside hybrid cloud and API data-flow diagrams.'),
      topic('S05.3', 'Migration & cutover readiness', 'Review Zero Trust VPN skills, Azure SQL or VMware checklists and production cutover gates.'),
    ],
    steps: [
      { heading: 'Define identity and gateway specs', text: 'Fill in the external API template and Microsoft Entra SCIM guide with the customer security architect.' },
      { heading: 'Record field-level ETL mapping rules', text: 'Pair source-to-target transformation rules with a hybrid data-flow diagram so delivery engineers see exact payloads.' },
      { heading: 'Verify readiness before production cutover', text: 'Run the Zero Trust skill and SQL or VMware checklists against target environments before cutover.' },
    ],
  },
  {
    code: 'S06', slug: 'rfp-security-compliance', name: 'RFP & security', label: 'RFP, security & compliance',
    title: 'RFP response, security questionnaire and compliance templates',
    lead: 'Qualify bids, track RFI questions and document security evidence with free resources from Noumi, an AI workspace for presales teams.',
    metaTitle: 'RFP & Security Templates for a 3-Step Review | Noumi',
    metaDescription: 'Download free Excel compliance matrices, GDPR DPA templates and RFP skills. Preview actual workbook tabs and AI skill prompts with no sign-up.',
    tint: '#e3dbf5',
    subs: [
      topic('S06.1', 'Bid decisions & RFP responses', 'Qualify bids with a pursuit scorecard, log RFI questions and draft enterprise RFP responses.'),
      topic('S06.2', 'Compliance matrices & vendor scoring', 'Build Excel traceability matrices and test SaaS bids on a weighted vendor scorecard.'),
      topic('S06.3', 'Security questionnaires', 'Extract buyer security PDF forms and map compliance proof in a cloud and AI workbook.'),
      topic('S06.4', 'Data privacy agreements', 'Check customer privacy drafts or share GDPR DPA, EU SCC, UK DPIA and HIPAA BAA templates.'),
      topic('S06.5', 'Cloud security & AI governance', 'Map controls across ISO 27001, SOC 2, FedRAMP, Azure security checklists and the EU AI Act.'),
    ],
    steps: [
      { heading: 'Qualify the bid', text: 'Before bidding, check whether your team can meet every mandatory RFP requirement by the deadline.' },
      { heading: 'Map requirements and questions', text: 'Cite evidence for each RFP clause in the matrix. Assign unresolved questions in the RFI tracker.' },
      { heading: 'Review security evidence', text: 'Before sharing security evidence, ask the control owner to verify the product, deployment and audit period.' },
    ],
  },
  {
    code: 'S07', slug: 'business-case-roi', name: 'Business case', label: 'Business case & ROI',
    title: 'ROI, TCO calculator and business case templates',
    lead: 'Calculate multi-year SaaS TCO, size Azure and AI workload spend and build CFO-ready business cases for presales teams defending deal budgets.',
    metaTitle: 'ROI, TCO & Business Case Templates (Free) — Noumi',
    metaDescription: 'Download free ROI calculators, SaaS TCO workbooks, Azure cost skills and CFO decks. Inspect sheet formulas and slide layouts with no sign-up.',
    tint: '#f5e7c0',
    subs: [
      topic('S07.1', 'ROI, TCO & build-vs-buy', 'Compare SaaS, on-premises and five-year build-or-buy costs across CapEx and OpEx budgets.'),
      topic('S07.2', 'Cloud & AI cost estimates', 'Estimate Azure and AI workload costs and check commitment discounts with a FinOps checklist.'),
      topic('S07.3', 'Pricing & option analysis', 'Model SaaS pricing tiers, test unit economics and run sensitivity checks on deal options.'),
      topic('S07.4', 'Executive business cases', 'Revise executive summaries and package cost models into CFO decks or approval documents.'),
    ],
    steps: [
      { heading: 'Enter baseline customer cost inputs', text: 'Plug current licensing, infrastructure and staffing figures into the three-year SaaS or five-year platform TCO workbook.' },
      { heading: 'Test cloud and sensitivity ranges', text: 'Run the Azure cost and sensitivity analysis skills to check payback periods under conservative adoption scenarios.' },
      { heading: 'Package numbers for finance sign-off', text: 'Transfer validated payback tables into the CFO approval deck and tighten prose with the executive summary skill.' },
    ],
  },
  {
    code: 'S08', slug: 'proposal-sow-handoff', name: 'Proposal & handoff', label: 'Proposal, SOW & handoff',
    title: 'Technical proposal, SOW and delivery handoff templates',
    lead: 'Turn discovery notes into a proposal, a statement of work and a handoff plan with templates from Noumi, an AI workspace for presales teams.',
    metaTitle: 'Proposal & SOW Templates for a 3-Step Handoff | Noumi',
    metaDescription: 'Download free SOW templates, MSA review skills, RACI workbooks and UAT plans. Preview contract clauses, tabs and handoff fields with no sign-up.',
    tint: '#d8ece5',
    subs: [
      topic('S08.1', 'Proposals & proof of delivery', 'Draft proposals from discovery notes alongside reference briefs and acceptance criteria.'),
      topic('S08.2', 'SOWs & contract redlines', 'Write implementation SOWs and SaaS SLAs or triage redlines across Word SOWs, NDAs and MSAs.'),
      topic('S08.3', 'Sales-to-delivery handoff', 'Brief customer success with technical handoff packs, onboarding plans and kickoff decks.'),
      topic('S08.4', 'RACI, UAT & go-live', 'Assign phase owners in a RACI workbook, track UAT sign-off and check Azure or AKS readiness.'),
    ],
    steps: [
      { heading: 'Draft the proposal', text: 'Use discovery notes to define the proposal scope. Cite only projects cleared for disclosure.' },
      { heading: 'Define acceptance in the SOW', text: 'For each SOW deliverable, name the reviewer, set a due date and define a measurable acceptance test.' },
      { heading: 'Hand off commitments', text: 'Give the delivery team the approved scope, owners and milestones. Flag decisions still awaiting approval.' },
    ],
  },
  {
    code: 'S09', slug: 'competitive-battlecards', name: 'Competitive', label: 'Competitive intelligence',
    title: 'Sales battlecard and competitive analysis templates',
    lead: 'Monitor public competitor docs, equip presales and reps with objection battlecards and run weighted bake-off and win-loss reviews on active deals.',
    metaTitle: 'Battlecard & Competitive Analysis Templates — Noumi',
    metaDescription: 'Download free battlecard playbooks, TCO comparison scorecards and win-loss guides. Preview matrix criteria and AI skill prompts with no sign-up.',
    tint: '#f3dde8',
    subs: [
      topic('S09.1', 'Competitor tracking', 'Track changes in competitor pricing and technical docs to build buyer-focused profiles.'),
      topic('S09.2', 'Battlecards & objection handling', 'Build field battlecards and an objection playbook for live discovery and demo calls.'),
      topic('S09.3', 'Feature, pricing & TCO comparisons', 'Score head-to-head capabilities, demo differentiators and annual TCO in weighted matrices.'),
      topic('S09.4', 'Win/loss reviews', 'Guide buyer debrief interviews, review transcripts and log patterns in a win-loss dashboard.'),
    ],
    steps: [
      { heading: 'Profile rival docs and pricing', text: 'Capture public release notes and pricing updates with the technical profiling skill before updating rep battlecards.' },
      { heading: 'Score bake-offs on buyer weights', text: 'Populate the head-to-head capability, demo differentiation and annual TCO scorecards using criteria from technical discovery.' },
      { heading: 'Update playbooks from win-loss notes', text: 'Run the quarterly win-loss analysis skill on buyer debriefs and refresh the objection library with verified gaps.' },
    ],
  },
  {
    code: 'S10', slug: 'presales-ops-qbr', name: 'Presales ops', label: 'Presales ops & QBR',
    title: 'Presales operations, enablement and QBR templates',
    lead: 'Coach active deals, capture Notion and Jira answers, run executive QBRs and score renewal or expansion accounts for presales and post-sale leaders.',
    metaTitle: 'Free Presales Ops, QBR & Renewal Templates — Noumi',
    metaDescription: 'Download free QBR decks, renewal risk scorecards, whitespace matrices and ops skills. Preview slide structures and workbook tabs with no sign-up.',
    tint: '#e4ecd9',
    subs: [
      topic('S10.1', 'Team cadence & deal reviews', 'Run GTM operating reviews, coach active enterprise deals and brief technical escalations.'),
      topic('S10.2', 'Knowledge base & voice of customer', 'Log Notion FAQs, search Confluence and Jira records and extract executive customer quotes.'),
      topic('S10.3', 'QBRs & executive reviews', 'Assess account health and present adoption or value realization in customer QBR decks.'),
      topic('S10.4', 'Renewals & expansion', 'Map account champions, score renewal risk for save playbooks and rank cross-sell whitespace.'),
    ],
    steps: [
      { heading: 'Capture field answers and quotes', text: 'Extract executive quotes from call transcripts and store recurring technical answers using the Notion FAQ capture skill.' },
      { heading: 'Prepare data-backed customer QBR decks', text: 'Review account health signals with the QBR preparation skill before filling the adoption and value realization deck.' },
      { heading: 'Score renewal risk and whitespace', text: 'Audit stakeholder coverage in the champion workbook, trigger save playbooks for at-risk renewals and map cross-sell targets.' },
    ],
  },
]
export const subOf = (code: string) => scenarios.flatMap((sc) => sc.subs).find((x) => x.code === code)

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

export type Resource = {
  slug: string
  title: string
  kind: 'template' | 'prompt' | 'skill' | 'guide'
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
    skillMd: string
    outputs: { label: string; format: string; href: string }[]
    files: string[]
    tools: string[]
  } | null
  skillFolder?: { name: string; entries: SkillEntry[] }
}

export const resources = data as Resource[]
export const scenarioFor = (item: { stage: string }) => scenarios.find((entry) => entry.slug === item.stage)!
export const scenarioResources = (slug: string) => resources.filter((item) => item.stage === slug)
export const scenarioPath = (slug: string) => root + '/' + slug
export const activeScenarios = () => scenarios.filter((entry) => scenarioResources(entry.slug).length > 0)
export const resourceAuthor = 'Noumi'
export const bySlug = (slug: string) => resources.find((r) => r.slug === slug)

export const kindLabels: Record<Resource['kind'], string> = { template: 'Template', guide: 'Guide', prompt: 'Prompt', skill: 'AI skill' }
export const credit = (item: Resource) => item.source?.by || resourceAuthor
export const fileExt = (item: Resource) => (item.file ? item.file.split('.').pop()!.toUpperCase() : item.format)
export const fileName = (item: Resource) => (item.file ? item.file.split('/').pop()! : item.slug)

export const collection = {
  all: {
    title: 'Free templates, AI skills and guides',
    nav: 'Free Library',
    description: 'Draft RFP responses, proposals and handoff plans with free resources from Noumi, an AI workspace for presales teams. No sign-up required.',
    path: root,
    kinds: ['template', 'guide', 'prompt', 'skill'] as Resource['kind'][],
  },
  templates: {
    title: 'Free document templates',
    nav: 'Templates',
    description: 'Free Excel, Word, PowerPoint, and diagram templates give you editable models, decks, and docs to adapt. Two original reference guides are included.',
    path: root + '/templates',
    kinds: ['template', 'guide'] as Resource['kind'][],
  },
  'ai-skills': {
    title: 'Free AI skills for presales',
    nav: 'AI Skills',
    description: 'Each free presales AI skill pairs a SKILL.md instruction file with actual worked outputs. Inspect the samples, then run the skill in your assistant.',
    path: root + '/ai-skills',
    kinds: ['skill', 'prompt'] as Resource['kind'][],
  },
}
export type Collection = keyof typeof collection
export const libraryLinks = (Object.keys(collection) as Collection[]).map((key) => ({ label: collection[key].nav, href: collection[key].path }))

export const resourcePaths = [
  root,
  collection.templates.path,
  collection['ai-skills'].path,
  ...activeScenarios().filter((entry) => scenarioResources(entry.slug).length > 1).map((entry) => scenarioPath(entry.slug)),
  ...resources.map(({ slug }) => pathFor(slug)),
]
export const resourceLastModified = '2026-12-14'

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
const libraryShareAlt = 'Collage of three presales deliverables showing an executive metrics dashboard, a cloud workflow diagram, and a CFO business case slide deck.'
const collectionMeta: Record<Collection, { title: string; description: string }> = {
  'all': {
    title: 'Free Presales Resources for 10 Deal Stages | Noumi',
    description: 'Browse free presales resources by task. Preview editable templates, AI skills and reference guides for RFPs, technical proposals and delivery handoffs.',
  },
  'templates': {
    title: 'Excel, Word and PowerPoint Presales Templates — Noumi',
    description: 'Get 88 editable workbooks, decks, and diagrams plus 2 reference guides for ROI, RFP scoring, and architecture. Start from a structured file.',
  },
  'ai-skills': {
    title: 'AI Skills and SKILL.md ZIPs for Presales — Noumi',
    description: 'Inspect 76 AI skill ZIPs with SKILL.md files and worked examples for discovery, security reviews, and handoff. Reuse structured instructions.',
  },
}

// Indexed by collection and page so the browser and search result describe the visible slice.
const pageMeta: Record<string, { title: string; description: string }> = {
  'all-2': {
    title: 'Free PoC plans and diagram templates',
    description: 'Plan technical deals with clear scope. Preview and download a PoC charter and go/no-go memo, mutual action plans, and AWS Draw.io diagrams.',
  },
  'all-3': {
    title: 'Free architecture and threat templates',
    description: 'System designs and threat reviews need clear artifacts. Preview and download PlantUML C4 templates, OWASP STRIDE models, and Entra SSO guides.',
  },
  'all-4': {
    title: 'Free cloud migration and RFP resources',
    description: 'Prepare technical bids and migration plans in one place. Inspect an Azure SQL migration checklist, cloud RFP templates, and Excel matrix skills.',
  },
  'all-5': {
    title: 'Free SaaS TCO and compliance templates',
    description: 'Model deal economics and compliance controls. Preview and download a three-year SaaS TCO calculator, SOC 2 policy files, and HIPAA BAA templates.',
  },
  'all-6': {
    title: 'Free SOW, UAT and business case files',
    description: 'Commercial sign-off and delivery handoffs depend on clear scope. Download a CFO business case deck, software SOW, and UAT sign-off workbook.',
  },
  'all-7': {
    title: 'Free QBR decks and win-loss scorecards',
    description: 'Support competitive evaluations and customer renewals. Preview and download a TCO comparison, QBR adoption deck, and renewal risk scorecard.',
  },
  'templates-2': {
    title: 'Free Azure, migration and RFI templates',
    description: 'Standardize technical assessments with editable workbooks. Download an Azure API gateway checklist, VMware migration review, and RFI log.',
  },
  'templates-3': {
    title: 'Free ROI models, SLA and SSP templates',
    description: 'Security, finance, and delivery reviews require structured files. Download FedRAMP SSP templates, a five-year AI cost model, and a SaaS SLA.',
  },
  'templates-4': {
    title: 'Free delivery RACI and battlecard files',
    description: 'Coordinate project handoffs and live competitive deals. Preview and download a delivery RACI workbook, AKS readiness checklists, and battlecards.',
  },
  'ai-skills-2': {
    title: 'Free architecture and RFP AI skills',
    description: 'Assess designs and bids using AI skills with worked examples. Preview and download skills for Google Cloud reviews, VPN migration, and PDF forms.',
  },
  'ai-skills-3': {
    title: 'Free TCO, redlining and deal AI skills',
    description: 'Reusable AI skills with worked examples support cost and legal reviews. Download skills for Azure TCO estimation, Word SOW redlining, and NDAs.',
  },
  'ai-skills-4': {
    title: 'Free QBR, renewal and account AI skills',
    description: 'Prepare account reviews with AI skills and worked examples. Download skills for technical escalation briefings, QBR prep, and whitespace plans.',
  },
}

export type LibraryQuery = { page?: string | string[]; q?: string | string[]; type?: string | string[] }

// Filtered searches keep the collection canonical. Its numbered pages have their own URLs.
export function collectionPath(kind: Collection, params: LibraryQuery) {
  const { path, kinds } = collection[kind]
  if (params.q || params.type) return path
  const count = resources.filter((r) => kinds.includes(r.kind)).length
  const { page } = resourcePage(Array.isArray(params.page) ? params.page[0] : params.page, count)
  return page > 1 ? path + '?page=' + page : path
}

function collectionInfo(kind: Collection, params: LibraryQuery) {
  const pathname = collectionPath(kind, params)
  const page = new URL(pathname, OFFICIAL_SITE_URL).searchParams.get('page')
  const entry = page && pageMeta[kind + '-' + page]
  const meta = collectionMeta[kind]
  return {
    pathname,
    page,
    title: page ? ((entry && entry.title) || meta.title.split(' — ')[0]) + ' · Page ' + page + ' — Noumi' : meta.title,
    description: entry ? entry.description : meta.description,
  }
}

export const libraryMeta = (kind: Collection, params: LibraryQuery = {}) => {
  const { title, pathname, description } = collectionInfo(kind, params)
  const meta = withShare(createOfficialMetadata({ title, description, pathname }), LIBRARY_SHARE, libraryShareAlt)
  return params.q || params.type ? { ...meta, robots: { index: false, follow: true } } : meta
}
export const resourceMeta = (item: Resource) => {
  const base = withShare(
    createOfficialMetadata({ title: item.metaTitle, description: item.metaDescription, pathname: pathFor(item.slug) }),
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
const site = () => ({ isPartOf: { '@id': url('/') + '#website' }, publisher: { '@id': url('/') + '#organization' }, inLanguage: 'en' })
function crumbs(id: string, items: { name: string; path: string }[]) {
  return {
    '@type': 'BreadcrumbList',
    '@id': id + '#breadcrumb',
    itemListElement: items.map(({ name, path }, index) => ({ '@type': 'ListItem', position: index + 1, name, item: url(path) })),
  }
}
const schemaType: Record<Resource['kind'], string> = { template: 'DigitalDocument', guide: 'DigitalDocument', prompt: 'CreativeWork', skill: 'SoftwareSourceCode' }
export function listingSchema(kind: Collection, params: LibraryQuery) {
  const page = collection[kind]
  const info = collectionInfo(kind, params)
  const id = url(info.pathname)
  const matches = resources.filter((r) => page.kinds.includes(r.kind))
  const { start, end } = resourcePage(info.page, matches.length)
  const listId = id + (info.page ? '#resources' : '#stages')
  const links = info.page
    ? matches.slice(start, end).map((r) => ({ name: r.title, url: url(pathFor(r.slug)) }))
    : activeScenarios().map((sc) => ({ name: sc.label, url: url(scenarioPath(sc.slug)) }))
  return {
    '@context': 'https://schema.org',
    '@graph': [
      ...SITE_ENTITIES,
      { '@type': 'CollectionPage', '@id': id + '#webpage', url: id, name: page.title, description: info.description, ...site(),
        primaryImageOfPage: { '@type': 'ImageObject', url: url(assetFor(LIBRARY_SHARE)) },
        breadcrumb: { '@id': id + '#breadcrumb' }, mainEntity: { '@id': listId } },
      crumbs(id, kind === 'all' ? [{ name: 'Home', path: '/' }, { name: 'Free Library', path: root }] : [{ name: 'Home', path: '/' }, { name: 'Free Library', path: root }, { name: page.nav, path: page.path }]),
      { '@type': 'ItemList', '@id': listId, numberOfItems: links.length,
        itemListElement: links.map((link, i) => ({ '@type': 'ListItem', position: i + 1, ...link })) },
    ],
  }
}
export function detailSchema(item: Resource) {
  const id = url(pathFor(item.slug))
  const scenario = scenarioFor(item)
  const download = item.skill?.zip || item.file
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
        '@type': 'WebPage', '@id': id + '#webpage', url: id, name: item.title, description: item.metaDescription, ...site(),
        ...(item.share ? { primaryImageOfPage: { '@type': 'ImageObject', url: url(assetFor(item.share)) } } : {}),
        ...(pageParts.length ? { hasPart: pageParts.length === 1 ? pageParts[0] : pageParts } : {}),
        speakable: {
          '@type': 'SpeakableSpecification',
          cssSelector: ['h1', '.fl-lead', '#fl-what + p', presalesRevisions[pathFor(item.slug)] ? '#fl-limits + p' : '#fl-worked-example + p'],
        },
        breadcrumb: { '@id': id + '#breadcrumb' }, mainEntity: { '@id': id + '#resource' }, dateModified: presalesRevisions[pathFor(item.slug)] ?? resourceLastModified,
      },
      crumbs(id, [{ name: 'Free Library', path: root }, { name: scenario.label, path: scenarioPath(scenario.slug) }, { name: item.title, path: pathFor(item.slug) }]),
      {
        '@type': schemaType[item.kind], '@id': id + '#resource', name: item.title, description: item.description, url: id, inLanguage: 'en',
        ...(item.shareTitle ? { alternateName: item.shareTitle } : {}),
        mainEntityOfPage: { '@id': id + '#webpage' }, isPartOf: { '@id': url(scenarioPath(scenario.slug)) + '#webpage' },
        isAccessibleForFree: true, about: item.topic, dateModified: presalesRevisions[pathFor(item.slug)] ?? resourceLastModified,
        keywords: item.searchTerms,
        learningResourceType: item.kind === 'skill' ? 'AI Skill' : item.kind === 'guide' ? 'Reference Guide' : 'Template',
        audience: { '@type': 'Audience', audienceType: 'Solutions Engineers, Presales Architects, Cloud and Security Teams' },
        ...(item.cover ? { image: url(assetFor(item.cover)) } : {}),
        author: { '@type': 'Organization', name: credit(item) },
        ...(item.source ? { license: { '@type': 'CreativeWork', name: item.source.license } } : {}),
        ...(item.kind === 'skill' ? { programmingLanguage: 'Markdown' } : {}),
        ...(download ? { encoding: { '@type': 'MediaObject', name: download.split('/').pop(), contentUrl: url(assetFor(download)), encodingFormat: fileFormat(download.split('.').pop()!).mime } } : {}),
        ...(item.companion ? { hasPart: { '@id': id + '#worked-example' } } : {}),
      },
      ...(item.companion ? [{
        '@type': 'DigitalDocument',
        '@id': id + '#worked-example',
        name: item.companion.sectionTitle,
        description: item.companion.summary,
        url: id + '#fl-worked-example',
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
      }] : []),
      ...(item.steps.length ? [{
        '@type': 'HowTo',
        '@id': id + '#fl-how',
        name: item.howTitle || 'How to use ' + item.topic,
        description: item.intro,
        isPartOf: { '@id': id + '#webpage' },
        ...(item.inputs.length ? { supply: item.inputs.map((name) => ({ '@type': 'HowToSupply', name })) } : {}),
        step: item.steps.map((text, index) => ({
          '@type': 'HowToStep',
          position: index + 1,
          name: 'Step ' + (index + 1),
          text,
        })),
      }] : []),
      ...(item.faq.length ? [{ '@type': 'FAQPage', '@id': id + '#fl-faq', isPartOf: { '@id': id + '#webpage' }, mainEntity: item.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }] : []),
    ],
  }
}
export const scenarioMeta = (scenario: Scenario) => {
  const list = scenarioResources(scenario.slug)
  const lead = list.find((r) => r.stageHero === 2) || list.find((r) => r.share)
  const base = withShare(
    createOfficialMetadata({ title: scenario.metaTitle, description: scenario.metaDescription, pathname: scenarioPath(scenario.slug) }),
    lead?.share || LIBRARY_SHARE, lead?.coverAlt || libraryShareAlt,
  )
  // A stage with a single resource is a thin page: keep it reachable but out of the index.
  return list.length > 1 ? base : { ...base, robots: { index: false, follow: true } }
}
export function scenarioSchema(scenario: Scenario, items: Resource[]) {
  const id = url(scenarioPath(scenario.slug))
  const image = items.find((item) => item.stageHero === 2)?.share || items.find((item) => item.share)?.share || LIBRARY_SHARE
  return {
    '@context': 'https://schema.org',
    '@graph': [
      ...SITE_ENTITIES,
      { '@type': 'CollectionPage', '@id': id + '#webpage', url: id, name: scenario.title, description: scenario.metaDescription, ...site(),
        primaryImageOfPage: { '@type': 'ImageObject', url: url(assetFor(image)) },
        breadcrumb: { '@id': id + '#breadcrumb' }, mainEntity: { '@id': id + '#resources' } },
      crumbs(id, [{ name: 'Home', path: '/' }, { name: 'Free Library', path: root }, { name: scenario.label, path: scenarioPath(scenario.slug) }]),
      { '@type': 'ItemList', '@id': id + '#resources', numberOfItems: items.length,
        itemListElement: items.map((item, index) => ({ '@type': 'ListItem', position: index + 1, url: url(pathFor(item.slug)), name: item.title })) },
    ],
  }
}

export function noticesSchema(items: Resource[]) {
  const id = url('/open-source-notices')
  return {
    '@context': 'https://schema.org',
    '@graph': [
      ...SITE_ENTITIES,
      { '@type': 'CollectionPage', '@id': id + '#webpage', url: id, name: 'Open source notices', ...site(),
        breadcrumb: { '@id': id + '#breadcrumb' }, mainEntity: { '@id': id + '#resources' } },
      crumbs(id, [{ name: 'Free Library', path: root }, { name: 'Notices', path: '/open-source-notices' }]),
      { '@type': 'ItemList', '@id': id + '#resources', numberOfItems: items.length,
        itemListElement: items.map((item, i) => ({ '@type': 'ListItem', position: i + 1, name: item.title, url: url(pathFor(item.slug)) })) },
    ],
  }
}
