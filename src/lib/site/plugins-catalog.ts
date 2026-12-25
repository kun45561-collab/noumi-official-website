import { getPluginDetailPath, PLUGIN_CATEGORIES, PLUGINS_PATH } from './plugin-navigation'
import catalogJson from './plugins-catalog.json'
import seoEnrichmentJson from './plugins-seo-enrichment.json'

export type PluginCategoryId = 'packages' | 'skills' | 'connectors' | 'mcp' | 'integrations'
export type WorkflowParam = 'insights' | 'requirements' | 'solutions' | 'proposals'

export interface PluginScenario {
  param: WorkflowParam
  short: string
  label: string
}

export interface PluginComponentItem {
  name: string
  rawName: string
  type: string
  description: string
}

export interface PluginWorkflowStep {
  t: string
  d: string
}

export interface PluginRecord {
  id: string
  slug: string
  h1?: string
  category: PluginCategoryId
  categoryLabel: string
  subType?: string
  name: string
  rawName: string
  summary: string
  description: string
  version: string
  updated: string
  scenarios: WorkflowParam[]
  universal: boolean
  tint?: string
  accent?: string
  connectors?: string[]
  deliverables?: string[]
  workflowTitle?: string
  workflowSteps?: PluginWorkflowStep[]
  protocol?: string
  setup?: { provider: string; guide: string; requirements: string }
  capabilities?: string[]
  examplePrompts: string[]
  components: PluginComponentItem[]
  cover?: string
  coverAlt?: string
  // Rendered width relative to the frame and top-left offset in percent of the original artwork.
  crop?: [number, number, number]
  detailCrop?: [number, number, number]
  resourceSlug?: string
  caseSlug?: string
  detailImg?: string
  orient?: 'landscape' | 'portrait'
  format?: string
  previewFile?: string
  order?: number
  tags: string[]
}

export interface PluginCategoryConfig {
  id: PluginCategoryId
  path: string
  tabLabel: string
  navLabel: string
  navSubtitle: string
  singular: string
  appTrainingType: string
}

export { getPluginDetailPath, PLUGINS_PATH } from './plugin-navigation'
export const PLUGINS_LAST_MODIFIED = '2026-12-25'

// Keep the approved Plugins headline consistent across the directory tabs.
export const PLUGINS_HUB_META = {
  h1: 'AI Plugins for Requirements Gathering, Proposals & Project Documentation',
  lead: 'Explore specialized AI plugins for requirements gathering, proposal writing, RFP responses, project management, documentation, and delivery.',
} as const

export { PLUGIN_CATEGORIES, PLUGINS_MENU_LINKS } from './plugin-navigation'

const CATEGORY_MAP = new Map<string, PluginCategoryConfig>(PLUGIN_CATEGORIES.map((c) => [c.id, c]))
const DATA = catalogJson as unknown as {
  scenarios: PluginScenario[]
  constellationOrder: string[]
  items: PluginRecord[]
}

export const PLUGIN_SCENARIOS: readonly PluginScenario[] = DATA.scenarios
export const PLUGIN_SCENARIO_MAP = new Map<WorkflowParam, PluginScenario>(
  DATA.scenarios.map((s) => [s.param, s]),
)

// Keep shared links to legacy entries working without promoting them in the directory.
export function isListedPlugin(item: Pick<PluginRecord, 'slug'>): boolean {
  return item.slug !== 'lark-cli' && item.slug !== 'lark-im'
}

const listed = DATA.items.filter(isListedPlugin)

export function getAllPlugins(): readonly PluginRecord[] {
  return listed
}

export function getPluginBySlug(slug: string): PluginRecord | undefined {
  return DATA.items.find((item) => item.slug === slug)
}

export function getCategoryBySlug(slug: string): PluginCategoryConfig | undefined {
  return CATEGORY_MAP.get(slug.toLowerCase())
}

export function getPluginsByCategory(category: PluginCategoryId): PluginRecord[] {
  return listed.filter((item) => item.category === category)
}

export function getConstellationNodes(): PluginRecord[] {
  const byName = new Map(DATA.items.map((item) => [item.name, item]))
  return DATA.constellationOrder
    .map((name) => byName.get(name))
    .filter((item): item is PluginRecord => Boolean(item))
}

export function getRelatedPlugins(item: PluginRecord, limit = 3): PluginRecord[] {
  const sameCat = listed.filter((other) => other.category === item.category)
  const myIdx = sameCat.findIndex((x) => x.slug === item.slug)
  if (myIdx < 0) return sameCat.slice(0, limit)
  const rotated: PluginRecord[] = []
  for (let offset = 1; offset < sameCat.length; offset++) {
    rotated.push(sameCat[(myIdx + offset) % sameCat.length])
  }
  // Keep deterministic cyclic rotation as tie-breaker so every item (including tail items like HR and arXiv) receives >= 2 inbound links
  const withOrder = rotated.map((cand, pos) => ({
    cand,
    pos,
    overlap: cand.scenarios.filter((s) => item.scenarios.includes(s)).length,
  }))
  // Pick immediate cyclic neighbor first to mathematically guarantee >= 2 inbound links across every item, then fill remaining by workflow overlap
  if (withOrder.length <= limit) return withOrder.map((x) => x.cand)
  const guaranteed = withOrder[0].cand
  const rest = withOrder.slice(1).sort((a, b) => b.overlap - a.overlap || a.pos - b.pos)
  return [guaranteed, ...rest.slice(0, limit - 1).map((x) => x.cand)]
}

/**
 * Builds auth-aware deep-link URLs into app.noumi.ai with unique per-placement UTM tracking.
 * Logged-in users land directly on the matching Agent Training tab (or Workspace home for IM);
 * logged-out visitors redirect automatically through /auth?redirect=... and return after signup.
 */
export interface CrossClusterLink {
  label: string
  href: string
  kind: string
}

export interface SkillSeoEnrichment {
  previewAlt: string
  previewCaption: string
  definition: string
  audienceLead: string
  tableLead: string
  scenarios: Array<{ role: string; title: string; body: string }>
  tableRows: Array<{ col1: string; col2: string; col3: string }>
  boundary: string
  crossLinks: CrossClusterLink[]
}

export interface PackageSeoEnrichment {
  previewAlt: string
  previewCaption: string
  definition: string
  boundary: string
  crossLinks: CrossClusterLink[]
}

export interface CategorySeoEnrichment {
  heading: string
  definition: string
  rows: Array<{ c1: string; c2: string; c3: string }>
  boundary: string
  crossLinks: CrossClusterLink[]
}

const SEO_ENRICHMENT = seoEnrichmentJson as unknown as {
  skills: Record<string, SkillSeoEnrichment>
  packages: Record<string, PackageSeoEnrichment>
  workflowCrossLinks: Record<string, CrossClusterLink[]>
  categories: Record<PluginCategoryId, CategorySeoEnrichment>
}

export function getSkillSeo(slug: string): SkillSeoEnrichment | undefined {
  return SEO_ENRICHMENT.skills[slug]
}

export function getPackageSeo(slug: string): PackageSeoEnrichment | undefined {
  return SEO_ENRICHMENT.packages[slug]
}

export function getCategorySeo(catId: PluginCategoryId): CategorySeoEnrichment | undefined {
  return SEO_ENRICHMENT.categories[catId]
}

const TOOL_CROSS_LINK_OVERRIDES: Record<string, CrossClusterLink[]> = {
  'google-drive': [
    {
      label: 'Contract Review Checklist',
      href: '/use-cases-library/contract-review-checklist',
      kind: 'Use Case',
    },
    {
      label: 'RFP Clarifications',
      href: '/use-cases-library/rfp-compliance-matrix',
      kind: 'Use Case',
    },
    {
      label: 'RFP Compliance Matrix in Excel',
      href: '/resources/rfp-compliance-matrix-template',
      kind: 'Template',
    },
  ],
  canva: [
    {
      label: 'Customer Evaluation Deck',
      href: '/use-cases-library/sales-presentation',
      kind: 'Use Case',
    },
    {
      label: 'Implementation Timeline',
      href: '/use-cases-library/implementation-timeline',
      kind: 'Use Case',
    },
    {
      label: 'CFO Approval Deck',
      href: '/resources/executive-business-case-and-cfo-approval-deck',
      kind: 'Template',
    },
  ],
  gmail: [
    {
      label: 'Meeting Follow-Up Email Case',
      href: '/use-cases-library/meeting-follow-up-email',
      kind: 'Use Case',
    },
    {
      label: 'RFP Compliance Matrix Case',
      href: '/use-cases-library/rfp-compliance-matrix',
      kind: 'Use Case',
    },
    {
      label: 'Proposal, SOW & Handoff Templates',
      href: '/resources/proposal-sow-handoff',
      kind: 'Templates',
    },
  ],
  'outlook-mail': [
    {
      label: 'Meeting Follow-Up Email Case',
      href: '/use-cases-library/meeting-follow-up-email',
      kind: 'Use Case',
    },
    {
      label: 'Contract Review Checklist Case',
      href: '/use-cases-library/contract-review-checklist',
      kind: 'Use Case',
    },
    {
      label: 'Proposal, SOW & Handoff Templates',
      href: '/resources/proposal-sow-handoff',
      kind: 'Templates',
    },
  ],
}

export function getCrossClusterLinks(item: PluginRecord): CrossClusterLink[] {
  if (item.category === 'skills') {
    return (
      SEO_ENRICHMENT.skills[item.slug]?.crossLinks || SEO_ENRICHMENT.workflowCrossLinks.requirements
    )
  }
  if (item.category === 'packages') {
    return (
      SEO_ENRICHMENT.packages[item.slug]?.crossLinks || SEO_ENRICHMENT.workflowCrossLinks.proposals
    )
  }
  if (TOOL_CROSS_LINK_OVERRIDES[item.slug]) {
    return TOOL_CROSS_LINK_OVERRIDES[item.slug]
  }
  if (item.slug === 'telegram') {
    return SEO_ENRICHMENT.workflowCrossLinks.telegram
  }
  if (item.slug === 'dropbox' || item.slug === 'onedrive') {
    return SEO_ENRICHMENT.workflowCrossLinks.proposals
  }
  if (item.slug === 'arxiv') return SEO_ENRICHMENT.workflowCrossLinks.insights
  const primaryWf = item.scenarios[0] || 'proposals'
  return SEO_ENRICHMENT.workflowCrossLinks[primaryWf] || SEO_ENRICHMENT.workflowCrossLinks.proposals
}

export function buildPluginAppUrl(options: {
  category?: PluginCategoryId | 'all'
  slug?: string
  placement: string
  landingPage?: string
}): string {
  const { category = 'all', slug, placement, landingPage } = options
  let baseUrl = 'https://app.noumi.ai/spaces/@me/training/library'

  if (slug === 'telegram' || slug === 'whatsapp' || slug === 'lark-im') {
    baseUrl = 'https://app.noumi.ai/spaces/@me/home'
  } else if (slug === 'lark-cli') {
    baseUrl = 'https://app.noumi.ai/spaces/@me/training?type=cli'
  } else if (category !== 'all') {
    const cfg = CATEGORY_MAP.get(category)
    if (cfg) {
      baseUrl =
        cfg.appTrainingType === 'home'
          ? 'https://app.noumi.ai/spaces/@me/home'
          : `https://app.noumi.ai/spaces/@me/training?type=${cfg.appTrainingType}`
    }
  }

  const url = new URL(baseUrl)
  url.searchParams.set('utm_source', 'noumi_site')
  url.searchParams.set('utm_medium', 'plugins')
  url.searchParams.set('utm_campaign', slug ? `plugin_${slug}` : `plugins_${category}`)
  url.searchParams.set('utm_content', placement)
  url.searchParams.set('content_cluster', `plugins_${category}`)
  url.searchParams.set(
    'page_type',
    slug ? 'plugins_detail' : category === 'all' ? 'plugins_hub' : 'plugins_category',
  )
  if (landingPage) {
    url.searchParams.set('landing_page', landingPage)
    url.searchParams.set('first_touch_landing_page', landingPage)
  }
  return url.toString()
}

export function getPluginsSitemapPaths(): Array<{ path: string; lastModified: string }> {
  const out: Array<{ path: string; lastModified: string }> = [
    { path: PLUGINS_PATH, lastModified: PLUGINS_LAST_MODIFIED },
  ]
  for (const cat of PLUGIN_CATEGORIES) {
    out.push({ path: cat.path, lastModified: PLUGINS_LAST_MODIFIED })
  }
  for (const item of listed) {
    out.push({
      path: getPluginDetailPath(item),
      lastModified: item.updated || PLUGINS_LAST_MODIFIED,
    })
  }
  return out
}

export const PLUGINS_FAQS = [
  {
    q: 'Why do connectors appear across multiple workflows?',
    a: 'Real deal work crosses stages. Tools like Notion, Google Drive, and Gmail feed account research, requirements analysis, and final proposal delivery, so Noumi makes each connected source available wherever a workflow needs it.',
  },
  {
    q: 'What is the difference between a Package, a Skill, a Connector, and an MCP server?',
    a: 'Packages bundle specialized skills for an entire job role. Skills are structured methods that produce specific deliverables. Connectors link your workplace apps. MCP servers use Model Context Protocol to connect external data and tools. Entries labeled Custom MCP require provider setup.',
  },
  {
    q: 'Can I work with Noumi from Telegram, WhatsApp, or Discord?',
    a: 'Yes. Request a client brief in Telegram or draft a reply in WhatsApp. For Discord, select Add custom channel and choose Discord (Gateway).',
  },
  {
    q: 'Are Noumi plugins free to try?',
    a: 'Yes. Create a free Noumi account and enable official connectors, skills, and role packages directly inside your workspace.',
  },
] as const
