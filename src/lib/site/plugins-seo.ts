import type { Metadata } from 'next'

import { createOfficialMetadata, OFFICIAL_LOGO, OFFICIAL_SITE_URL } from '@/lib/site/official-site'
import { buildPreferredAbsoluteUrl } from '@/lib/site/url'

import {
  getCategoryBySlug,
  getPluginDetailPath,
  isListedPlugin,
  PLUGIN_CATEGORIES,
  PLUGINS_HUB_META,
  PLUGINS_PATH,
  type PluginCategoryConfig,
  type PluginCategoryId,
  type PluginRecord,
} from './plugins-catalog'

const HUB_TITLE = 'AI Plugins for Requirements & Proposals | Noumi'
const PLUGINS_PREVIEW = '/assets/usecase-library/rfp-compliance-matrix-library.webp'

const CATEGORY_META: Record<PluginCategoryId, { title: string; description: string }> = {
  connectors: {
    title: 'AI Connectors for Email, CRM & Project Files | Noumi',
    description:
      'Connect email, CRM, drives and chat to Noumi. Bring client threads and files into discovery, requirements and proposal work without switching apps.',
  },
  mcp: {
    title: 'MCP Servers for Research & Delivery | Noumi',
    description:
      'Use MCP servers in Noumi to check bookings, trace delivery risks and verify RFP evidence. Browse managed servers and tools that need custom setup.',
  },
  skills: {
    title: 'AI Skills for Presales & Delivery Teams | Noumi',
    description:
      'Run AI skills in Noumi to turn requirements into editable compliance matrices, architecture diagrams, TCO models, prototypes and proposals.',
  },
  packages: {
    title: 'AI Role Packages for Sales & Business Teams | Noumi',
    description:
      'Add a package of AI skills for your role in Noumi. Browse toolkits for sales, product, data, legal, finance, design, marketing, HR and productivity.',
  },
  integrations: {
    title: 'Messaging Integrations for Client Work | Noumi',
    description:
      'Message Noumi on Telegram or WhatsApp to check requirements and draft replies. Connect Discord as a custom channel to turn team updates into handoffs.',
  },
}

const DETAIL_TITLES: Record<string, string> = {
  'official-sales-plugin': 'Sales AI Package for Discovery & Deal Prep | Noumi',
  'official-product-management-plugin': 'Product Management AI Package for Specs | Noumi',
  'official-data-analyst-plugin': 'Data Analyst AI Package for SQL & Dashboards | Noumi',
  'official-legal-plugin': 'Legal AI Package for Contract Review | Noumi',
  'official-finance-plugin': 'Finance AI Package for CFO Cases & Analysis | Noumi',
  'official-design-plugin': 'Design AI Package for UX Review & Handoff | Noumi',
  'official-marketing-plugin': 'Marketing AI Package for Campaigns & Messaging | Noumi',
  'official-productivity-plugin': 'Productivity AI Package for Project Briefings | Noumi',
  'official-hr-plugin': 'HR AI Package for Interviews & Onboarding | Noumi',
  'customer-requirements-analysis': 'Customer Requirements Analysis & RFP Matrices | Noumi',
  'drawio-diagramming': 'draw.io Diagramming for Editable Architecture | Noumi',
  'customer-solution-word': 'Customer Solution Proposal Skill for Word | Noumi',
  'customer-solution-ppt': 'Customer Solution Deck Skill for Buyer Reviews | Noumi',
  'cost-benefit-analysis': 'Cost-Benefit Analysis Skill for TCO & ROI | Noumi',
  'prototype-system-generator': 'Prototype Generator for Clickable Web Demos | Noumi',
  'audience-first-deliverables': 'Audience-First Review for Proposals & Memos | Noumi',
  'map-business-process': 'Business Process Mapping for Role Handoffs | Noumi',
  'business-process-modeling': 'Business Process Modeling for Workflows | Noumi',
  'conduct-business-research': 'Business Research Skill for Buying Context | Noumi',
  'customer-background-research': 'Customer Background Research for Discovery | Noumi',
  'customer-visit-prep': 'Customer Visit Prep for Discovery Meetings | Noumi',
  'data-report-studio': 'Data Report Studio for Deal Analysis | Noumi',
  'write-and-update-requirements-frd': 'Functional Requirements (FRD) Drafting Skill | Noumi',
  'prioritization-frameworks': 'Prioritization Frameworks for Weighted Scoring | Noumi',
  'swot-analysis': 'SWOT Analysis Skill for Competitive Decisions | Noumi',
  'define-solution-and-scope-brd': 'Solution Scope & BRD Skill for Delivery Plans | Noumi',
  'template-based-docx-xlsx': 'Template-Based Word & Excel for Client Forms | Noumi',
  linkedin: 'LinkedIn Connector for Client Call Prep | Noumi',
  salesforce: 'Salesforce Connector for Deal & Demo Prep | Noumi',
  gmail: 'Gmail Connector for Client Follow-Ups | Noumi',
  'google-drive': 'Google Drive Connector for RFP Files | Noumi',
  notion: 'Notion Connector for Specs & Decision Reviews | Noumi',
  'outlook-calendar': 'Outlook Calendar Connector for Demo Planning | Noumi',
  slack: 'Slack Connector for Decisions & Action Recaps | Noumi',
  'microsoft-teams': 'Microsoft Teams Connector for Project Handoffs | Noumi',
  basecamp: 'Basecamp Connector for Milestone Reviews | Noumi',
  dropbox: 'Dropbox Connector for Bid Files & Approvals | Noumi',
  canva: 'Canva Connector for Client Presentations | Noumi',
  onedrive: 'OneDrive Connector for Requirements & Quotes | Noumi',
  'outlook-mail': 'Outlook Mail Connector for Client Replies | Noumi',
  calendly: 'Calendly MCP Server for Demo Bookings | Noumi',
  'atlassian-rovo': 'Atlassian Rovo MCP for Jira & Confluence Scope | Noumi',
  'box-mcp': 'Box MCP Setup for Approved RFP Evidence | Noumi',
  'asana-mcp': 'Asana MCP Setup for Milestone Updates | Noumi',
  'miro-mcp': 'Miro MCP Setup for Workshop Requirements | Noumi',
  'docusign-mcp': 'Docusign MCP Setup for Bid Signatures | Noumi',
  'hubspot-mcp': 'HubSpot MCP Setup for Deal Qualification | Noumi',
  linear: 'Linear MCP Server for Launch Readiness | Noumi',
  github: 'GitHub MCP Server for RFP Release Evidence | Noumi',
  firecrawl: 'Firecrawl MCP Server for Vendor Web Research | Noumi',
  qcc: 'QCC MCP Server for Bid Entity Verification | Noumi',
  'rss-reader': 'RSS Reader MCP Server for Client Updates | Noumi',
  'twitter-x': 'Twitter / X MCP Server for Account Research | Noumi',
  arxiv: 'arXiv MCP Server for Pilot Benchmark Checks | Noumi',
  'lark-cli': 'Lark & Feishu CLI Integration for Workspaces | Noumi',
  telegram: 'Telegram Integration for Client Briefs | Noumi',
  whatsapp: 'WhatsApp Integration for Requirement Checks | Noumi',
  'lark-im': 'Lark & Feishu Chat Integration for Project Work | Noumi',
  discord: 'Discord Integration for Project Handoffs | Noumi',
}

const DETAIL_DESCRIPTIONS: Record<string, string> = {
  salesforce:
    'Check Salesforce deal dates, demo priorities and quote details in Noumi. Use the opportunity record to prepare the next call and draft the buyer follow-up.',
  'atlassian-rovo':
    'Set up Atlassian Rovo as a custom MCP server in Noumi. Trace approved scope from Confluence decisions to Jira issues before a delivery review.',
  'box-mcp':
    'Set up Box as a custom MCP server in Noumi. Answer RFP questions with approved policies and certificates, and flag missing evidence before submission.',
  'asana-mcp':
    'Use Asana as a custom MCP server in Noumi to check task owners, project dependencies and due dates before writing a client milestone update.',
  'miro-mcp':
    'Set up Miro as a custom MCP server in Noumi. Turn workshop notes and process maps into draft requirements with open decisions for stakeholder review.',
  'docusign-mcp':
    'Use Docusign as a custom MCP server in Noumi to check envelope status against a bid checklist and see who should follow up on each missing signature.',
  'hubspot-mcp':
    'Set up HubSpot as a custom MCP server in Noumi. Compare company and deal records with buyer emails to prepare discovery questions and qualify the opportunity.',
  'lark-cli':
    'Connect Noumi to Lark and Feishu through the managed CLI. Search Docs and Wiki, update Base records or summarize meeting minutes in one workspace.',
  telegram:
    'Message Noumi on Telegram to research accounts, check mail or draft replies between meetings. Pair the bot with your workspace in one scan.',
  whatsapp:
    'Forward client questions and voice notes to Noumi on WhatsApp. Check them against your workspace knowledge base and get draft replies to review.',
  'lark-im':
    'Mention Noumi in Lark and Feishu chats to summarize a decision, find a project spec or draft a deliverable without leaving the discussion.',
  discord:
    'Connect Discord as a custom channel in Noumi. Share an engineering update and turn it into a handoff that your project team can review.',
}

function pluginMetadata(
  options: {
    title: string
    description: string
    pathname: string
    image?: string
    imageAlt?: string
  },
  indexable = true,
): Metadata {
  const {
    image = PLUGINS_PREVIEW,
    imageAlt = 'Noumi RFP compliance matrix preview',
    ...input
  } = options
  const metadata = createOfficialMetadata({ ...input, image })
  const isTestEnvironment = ['local', 'staging'].includes(process.env.NEXT_PUBLIC_APP_ENV || '')

  return {
    ...metadata,
    openGraph: { ...metadata.openGraph, images: [{ url: absolute(image), alt: imageAlt }] },
    robots: { index: indexable && !isTestEnvironment, follow: indexable && !isTestEnvironment },
  }
}

export function createPluginsHubMetadata(indexable = true): Metadata {
  return pluginMetadata(
    {
      title: HUB_TITLE,
      description: PLUGINS_HUB_META.lead,
      pathname: PLUGINS_PATH,
    },
    indexable,
  )
}

export function createPluginCategoryMetadata(
  category: PluginCategoryConfig,
  indexable = true,
): Metadata {
  return pluginMetadata({ ...CATEGORY_META[category.id], pathname: category.path }, indexable)
}

function getDetailDescription(item: PluginRecord): string {
  const override = DETAIL_DESCRIPTIONS[item.slug]
  if (override) return override

  const summary = item.summary.trim().replace(/\.?$/, '.')
  if (summary.length >= 120) return summary

  const candidates = {
    packages: [
      `Includes ${item.components.length} skills, deliverable previews and example prompts in Noumi.`,
      `Try ${item.components.length} specialized skills with example prompts in Noumi.`,
      `Includes ${item.components.length} specialized skills in Noumi.`,
    ],
    skills: [
      'See a deliverable preview, role scenarios and example prompts in Noumi.',
      'See the output preview and copy an example prompt for Noumi.',
      'Try the skill with example prompts in Noumi.',
    ],
    connectors: [
      'Connect via OAuth 2.0 in Noumi and see the workflow and example prompts.',
      'Connect via OAuth 2.0 in Noumi and try the workflow.',
      'Connect via OAuth 2.0 in Noumi.',
    ],
    mcp: [
      'Enable the managed MCP server in Noumi and try the example workflow.',
      'Try the managed MCP server with example prompts in Noumi.',
      'Enable this managed MCP server in Noumi.',
    ],
    integrations: ['See how it works and connect your workspace in Noumi.'],
  }[item.category]

  return (
    candidates
      .map((detail) => `${summary} ${detail}`)
      .find((text) => text.length >= 120 && text.length <= 160) || summary
  )
}

export function createPluginDetailMetadata(item: PluginRecord): Metadata {
  return pluginMetadata(
    {
      title: DETAIL_TITLES[item.slug] || `${item.name} ${item.categoryLabel} | Noumi`,
      description: getDetailDescription(item),
      pathname: getPluginDetailPath(item),
      image: item.cover,
      imageAlt: item.cover ? item.coverAlt || `${item.name} deliverable preview` : undefined,
    },
    isListedPlugin(item),
  )
}

function absolute(pathname: string): string {
  return buildPreferredAbsoluteUrl(pathname, OFFICIAL_SITE_URL)
}

const websiteId = absolute('/#website')
const organizationId = absolute('/#organization')

function pluginGraph(...pageEntities: Record<string, unknown>[]) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': organizationId,
        name: 'Noumi',
        url: absolute('/'),
        logo: absolute(OFFICIAL_LOGO),
        sameAs: [
          'https://www.youtube.com/@Noumi-AI',
          'https://www.linkedin.com/company/noumi-ai',
          'https://x.com/Noumi_ai',
        ],
      },
      {
        '@type': 'WebSite',
        '@id': websiteId,
        name: 'Noumi',
        url: absolute('/'),
        publisher: { '@id': organizationId },
      },
      ...pageEntities,
    ],
  }
}

export function buildPluginsCollectionJsonLd(
  category?: PluginCategoryConfig,
  items?: readonly PluginRecord[],
) {
  const url = absolute(category?.path || PLUGINS_PATH)
  const entries = category
    ? items?.map((item) => ({ name: item.name, path: getPluginDetailPath(item) }))
    : PLUGIN_CATEGORIES.map((category) => ({ name: category.tabLabel, path: category.path }))

  return pluginGraph({
    '@type': 'CollectionPage',
    '@id': `${url}#webpage`,
    url,
    name: PLUGINS_HUB_META.h1,
    description: PLUGINS_HUB_META.lead,
    isPartOf: { '@id': websiteId },
    ...(entries && {
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: entries.length,
        itemListElement: entries.map(({ name, path }, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          item: { '@type': 'WebPage', name, url: absolute(path) },
        })),
      },
    }),
  })
}

export function buildPluginDetailJsonLd(item: PluginRecord, lead: string) {
  const category = getCategoryBySlug(item.category)!
  const url = absolute(getPluginDetailPath(item))
  const breadcrumbId = `${url}#breadcrumb`

  return pluginGraph(
    {
      '@type': 'WebPage',
      '@id': `${url}#webpage`,
      url,
      name: item.h1 ?? item.name,
      description: lead,
      dateModified: item.updated,
      isPartOf: { '@id': websiteId },
      breadcrumb: { '@id': breadcrumbId },
    },
    {
      '@type': 'BreadcrumbList',
      '@id': breadcrumbId,
      itemListElement: [
        { name: 'Plugins', item: absolute(PLUGINS_PATH) },
        { name: category.tabLabel, item: absolute(category.path) },
        { name: item.name, item: url },
      ].map((crumb, index) => ({ '@type': 'ListItem', position: index + 1, ...crumb })),
    },
  )
}

export function serializePluginJsonLd(graph: ReturnType<typeof pluginGraph>): string {
  return JSON.stringify(graph).replace(/</g, '\\u003c')
}
