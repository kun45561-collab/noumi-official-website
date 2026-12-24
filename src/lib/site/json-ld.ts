import { featureReplacement } from './feature-routes'
import { featureCards, featureQuestions } from './feature-hub'
import { OFFICIAL_LOGO, OFFICIAL_SITE_URL } from '@/lib/site/official-site'
import { INTRO_VIDEO_DESKTOP_PATH, INTRO_VIDEO_POSTER_PATH } from '@/lib/site/intro-video'
import { BASIC_MONTHLY_CREDITS, PRICING_PLANS } from '@/lib/site/pricing-plans'

/** 结构化数据可序列化对象。 */
export type JsonLdObject = Record<string, unknown>

/** Noumi 产品介绍，供首页和定价页复用。 */
const NOUMI_PRODUCT_DESCRIPTION =
  'Noumi is an AI workspace for presales teams and solution consultants. It helps them turn customer requirements and project knowledge into technical proposals, compliance matrices, and editable presentations.'

/** 官网根地址，JSON-LD 文档要求首页保留结尾斜杠。 */
const OFFICIAL_HOME_URL = `${OFFICIAL_SITE_URL}/`

/** 官网品牌 Logo 绝对地址。 */
const OFFICIAL_LOGO_URL = `${OFFICIAL_SITE_URL}${OFFICIAL_LOGO}`

/** Noumi 官方社媒账号。 */
const OFFICIAL_SOCIAL_PROFILES = [
  'https://x.com/Noumi_ai',
  'https://www.linkedin.com/company/noumi-ai/',
  'https://www.youtube.com/@Noumi-AI',
] as const

/** Noumi 对外售卖方案，用于 SoftwareApplication offers。 */
const ANNUAL_BILLING = {
  '@type': 'QuantitativeValue',
  value: 1,
  unitCode: 'ANN',
} as const

export const NOUMI_OFFERS = [
  {
    '@type': 'Offer',
    name: 'Basic',
    price: '0',
    priceCurrency: 'USD',
    description: `${BASIC_MONTHLY_CREDITS} credits per month.`,
  },
  ...(['pro', 'max'] as const).map((plan) => ({
    '@type': 'Offer',
    name: PRICING_PLANS[plan].name,
    price: PRICING_PLANS[plan].total,
    priceCurrency: 'USD',
    priceSpecification: {
      '@type': 'UnitPriceSpecification',
      price: PRICING_PLANS[plan].total,
      priceCurrency: 'USD',
      billingDuration: ANNUAL_BILLING,
    },
  })),
] as const

/** 首页与定价页共用的 SoftwareApplication 节点。 */
const NOUMI_SOFTWARE_APPLICATION_NODE = {
  '@type': 'SoftwareApplication',
  name: 'Noumi',
  url: OFFICIAL_HOME_URL,
  applicationCategory: 'BusinessApplication',
  operatingSystem: 'Web',
  description: NOUMI_PRODUCT_DESCRIPTION,
  offers: NOUMI_OFFERS,
} as const

/** 文档指定的页面级 SEO 文案。 */
export const OFFICIAL_JSON_LD_PAGE_META = {
  features: {
    title: 'Specialized AI agent built for serious work | Noumi',
    description:
      'See how Noumi plans and completes complex tasks, remembers customer requirements across projects and learns your review standards for future proposals.',
    pathname: '/features',
  },
  useCases: {
    title: 'Noumi Use Cases: Proposals, Matrices, Diagrams & Decks',
    description:
      'See real presales deliverables built with Noumi: proposals, compliance matrices, diagrams, ROI models, and evaluation decks, from discovery to sign-off.',
    pathname: '/use-cases',
  },
  blog: {
    title: 'Noumi Blog: Guides for Presales & Complex Work',
    description:
      'Practical guides on RFPs, proposals, compliance matrices, and presales deliverables, plus AI tool comparisons and workflows that keep output accurate.',
    pathname: '/blog',
  },
  pricing: {
    title: 'Noumi Pricing: Basic, Pro, Max & Enterprise Plans',
    description:
      'Compare Noumi plans side by side — Basic, Pro, Max, and Enterprise, with monthly or yearly billing. See exactly what each tier includes before you start.',
    pathname: '/pricing',
  },
  about: {
    title: 'About Noumi | An AI Teammate for Serious Work',
    description:
      "We're a tight-knit team creating trustworthy AI that understands your context and sees complex requirements through to real business outcomes.",
    pathname: '/about',
  },
  contact: {
    title: 'Have a Question? Reach the Noumi Team Directly | Noumi',
    description:
      'Have a question or feedback? Reach the Noumi team at official@noumi.ai — we respond personally to every message and love hearing from users.',
    pathname: '/contact',
  },
} as const

/** 文档指定的共用 FAQ 结构化数据条目。 */
const NOUMI_SHARED_FAQ_ENTITIES = [
  {
    '@type': 'Question',
    name: 'How is Noumi different from ChatGPT or other AI assistants?',
    acceptedAnswer: {
      '@type': 'Answer',
      text: 'Most AI assistants start fresh with every new conversation. Noumi maintains persistent memory across sessions — it knows your projects, preferences, and working rules without you re-explaining them. It also executes multi-step tasks autonomously and accumulates your work patterns into reusable skills over time, so it gets meaningfully better the more you use it.',
    },
  },
  {
    '@type': 'Question',
    name: 'What file types can Noumi work with?',
    acceptedAnswer: {
      '@type': 'Answer',
      text: 'Noumi handles documents (Word, PDF), spreadsheets (Excel, CSV), images (PNG, JPG), and audio files (MP3, WAV, M4A). Files can be uploaded directly to a project workspace, and Noumi processes them as part of any task — no separate import step required.',
    },
  },
  {
    '@type': 'Question',
    name: 'How does persistent memory actually work?',
    acceptedAnswer: {
      '@type': 'Answer',
      text: 'When you correct an output, set a rule, or describe a preference, Noumi saves it as a memory entry tied to your project or your global profile. On future tasks, those entries are loaded automatically and shape how Noumi works. You can review, edit, or delete any entry at any time through the Evolution Report.',
    },
  },
  {
    '@type': 'Question',
    name: 'Can my team use the same workspace?',
    acceptedAnswer: {
      '@type': 'Answer',
      text: "Yes. Workspace owners can invite collaborators on a per-project basis. Collaborators can access files, open new work threads, and contribute to the project — but cannot see each other's private conversations. File changes sync in real time across everyone in the project.",
    },
  },
  {
    '@type': 'Question',
    name: 'What is the Agent Training Ground?',
    acceptedAnswer: {
      '@type': 'Answer',
      text: 'The Agent Training Ground is where you proactively build project-level skills. Upload style guides, report templates, evaluation criteria, or any reference material — Noumi reads them and converts them into structured skill entries it applies automatically to every relevant task in that project.',
    },
  },
  {
    '@type': 'Question',
    name: 'Do I need to set anything up before using Noumi?',
    acceptedAnswer: {
      '@type': 'Answer',
      text: 'No manual configuration required. After registration, Noumi guides you through a short onboarding: upload your résumé or LinkedIn profile, and it recommends a matched set of professional skills to install. You can be up and running in under five minutes.',
    },
  },
] as const

/** 同一组实体 ID 供页面图谱中的发布方和所属站点引用。 */
export const SITE_ENTITIES = [
  {
    '@type': 'WebSite',
    '@id': OFFICIAL_HOME_URL + '#website',
    publisher: { '@id': OFFICIAL_HOME_URL + '#organization' },
    name: 'Noumi',
    url: OFFICIAL_HOME_URL,
  },
  {
    '@type': 'Organization',
    '@id': OFFICIAL_HOME_URL + '#organization',
    name: 'Noumi',
    url: OFFICIAL_HOME_URL,
    logo: {
      '@type': 'ImageObject',
      url: OFFICIAL_LOGO_URL,
    },
    description: NOUMI_PRODUCT_DESCRIPTION,
    sameAs: OFFICIAL_SOCIAL_PROFILES,
  },
] as const

/** 首页 WebSite + Organization + SoftwareApplication 结构化数据。 */
export const HOME_JSON_LD = {
  '@context': 'https://schema.org',
  '@graph': [...SITE_ENTITIES, { ...NOUMI_SOFTWARE_APPLICATION_NODE, offers: [NOUMI_OFFERS[0]] }],
} satisfies JsonLdObject

/** 首页介绍视频结构化数据；与站点图谱分开输出，避免 CMS 页面覆盖时丢失视频信息。 */
export const HOME_INTRO_VIDEO_JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'VideoObject',
  name: 'Meet Noumi: Your Secure Workspace for Requirements, Proposals, Decks and More',
  description:
    'Meet Noumi: a secure AI workspace for Business & Solutions professionals. It helps you turn requirements into a more compelling solution, with less rework and fewer gaps.',
  uploadDate: '2026-10-19',
  thumbnailUrl: `${OFFICIAL_SITE_URL}${INTRO_VIDEO_POSTER_PATH}`,
  contentUrl: `${OFFICIAL_SITE_URL}${INTRO_VIDEO_DESKTOP_PATH}`,
  duration: 'PT2M13S',
  publisher: {
    '@type': 'Organization',
    name: 'Noumi',
    logo: {
      '@type': 'ImageObject',
      url: OFFICIAL_LOGO_URL,
    },
  },
} satisfies JsonLdObject

const featuresUrl = OFFICIAL_SITE_URL + '/features'

export const FEATURES_PAGE_JSON_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'CollectionPage',
      '@id': featuresUrl + '#webpage',
      name: OFFICIAL_JSON_LD_PAGE_META.features.title,
      description: OFFICIAL_JSON_LD_PAGE_META.features.description,
      url: featuresUrl,
      isPartOf: { '@id': SITE_ENTITIES[0]['@id'] },
      publisher: { '@id': SITE_ENTITIES[1]['@id'] },
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: OFFICIAL_HOME_URL },
        { '@type': 'ListItem', position: 2, name: 'Features', item: featuresUrl },
      ],
    },
    {
      '@type': 'ItemList',
      name: 'Noumi Features',
      numberOfItems: featureCards.length,
      itemListElement: featureCards.map((card, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: card.label,
        url: OFFICIAL_SITE_URL + card.href,
      })),
    },
  ],
} satisfies JsonLdObject

export const FEATURES_FAQ_JSON_LD = {
  '@type': 'FAQPage',
  '@id': featuresUrl + '#faq',
  mainEntity: featureQuestions.map(({ question, answer }) => ({
    '@type': 'Question',
    name: question,
    acceptedAnswer: { '@type': 'Answer', text: answer },
  })),
} satisfies JsonLdObject

/** Keep published CMS overrides and add only missing entity types to a page graph. */
export function completeFeatureGraph(schema: object) {
  if (!('@graph' in schema) || !Array.isArray(schema['@graph'])) return schema
  const graph = schema['@graph'].map((node) => {
    // Only replace the retired catalogue in seeded CMS graphs. Keep editorial overrides.
    if (node?.['@type'] !== 'ItemList' || !Array.isArray(node.itemListElement)) return node
    const retired = node.itemListElement.some(
      (item: { url?: string }) =>
        typeof item?.url === 'string' &&
        featureReplacement(item.url.replace(/^https?:\/\/[^/]+/i, '')),
    )
    return retired ? { ...node, ...FEATURES_PAGE_JSON_LD['@graph'][2] } : node
  })
  const missing = [...SITE_ENTITIES, FEATURES_FAQ_JSON_LD].filter(
    (entity) =>
      !graph.some((node) => node?.['@type'] === entity['@type'] || node?.['@id'] === entity['@id']),
  )
  return { ...schema, '@graph': [...graph, ...missing] }
}

/** Use Cases 聚合页 WebPage + BreadcrumbList 结构化数据。 */
export const USE_CASES_PAGE_JSON_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      name: OFFICIAL_JSON_LD_PAGE_META.useCases.title,
      description: OFFICIAL_JSON_LD_PAGE_META.useCases.description,
      url: `${OFFICIAL_SITE_URL}/use-cases`,
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home',
          item: OFFICIAL_HOME_URL,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Use Cases',
          item: `${OFFICIAL_SITE_URL}/use-cases`,
        },
      ],
    },
  ],
} satisfies JsonLdObject

/** Use Cases 聚合页 FAQPage 结构化数据。 */
export const USE_CASES_FAQ_JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: NOUMI_SHARED_FAQ_ENTITIES,
} satisfies JsonLdObject

/** Blog 聚合页 WebPage + BreadcrumbList 结构化数据。 */
export const BLOG_PAGE_JSON_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      name: OFFICIAL_JSON_LD_PAGE_META.blog.title,
      description: OFFICIAL_JSON_LD_PAGE_META.blog.description,
      url: `${OFFICIAL_SITE_URL}/blog`,
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home',
          item: OFFICIAL_HOME_URL,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Blog',
          item: `${OFFICIAL_SITE_URL}/blog`,
        },
      ],
    },
  ],
} satisfies JsonLdObject

/**
 * 生成 Pricing 页 WebPage + BreadcrumbList + SoftwareApplication 结构化数据。
 * Offer 价格由 CMS 视图传入，避免与页面展示价格脱节。
 * @param options 页面标题、描述与 Offer 列表
 * @returns 结构化数据对象
 */
export function createPricingPageJsonLd(options: {
  title: string
  description: string
  offers: JsonLdObject[]
}): JsonLdObject {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        name: options.title,
        description: options.description,
        url: `${OFFICIAL_SITE_URL}/pricing`,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: OFFICIAL_HOME_URL,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Pricing',
            item: `${OFFICIAL_SITE_URL}/pricing`,
          },
        ],
      },
      { ...NOUMI_SOFTWARE_APPLICATION_NODE, offers: options.offers },
    ],
  }
}

/** About 页 AboutPage + BreadcrumbList 结构化数据。 */
export const ABOUT_PAGE_JSON_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'AboutPage',
      name: OFFICIAL_JSON_LD_PAGE_META.about.title,
      description: OFFICIAL_JSON_LD_PAGE_META.about.description,
      url: `${OFFICIAL_SITE_URL}/about`,
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home',
          item: OFFICIAL_HOME_URL,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'About',
          item: `${OFFICIAL_SITE_URL}/about`,
        },
      ],
    },
  ],
} satisfies JsonLdObject

/** Contact 页 ContactPage + BreadcrumbList 结构化数据。 */
export const CONTACT_PAGE_JSON_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'ContactPage',
      name: OFFICIAL_JSON_LD_PAGE_META.contact.title,
      description: OFFICIAL_JSON_LD_PAGE_META.contact.description,
      url: `${OFFICIAL_SITE_URL}/contact`,
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home',
          item: OFFICIAL_HOME_URL,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Contact',
          item: `${OFFICIAL_SITE_URL}/contact`,
        },
      ],
    },
  ],
} satisfies JsonLdObject
