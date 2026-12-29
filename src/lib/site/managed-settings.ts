import { PLUGINS_MENU_LINKS, PLUGINS_PATH } from './plugin-navigation'
import 'server-only'
import { freeLibraryMenuLinks } from './header-defaults'
import { MEMES_PATH } from './meme-categories'
import { withUseCaseLibraryMenu } from './usecase-library-menu'
import { cache } from 'react'
import type { Metadata } from 'next'
import { createOfficialMetadata as defaults, OFFICIAL_SITE_URL } from './official-site'
import type { MenuSetting, SeoConfig } from '@/payload-types'

export const getMenuSettings = cache(async (): Promise<MenuSetting | null> => {
  const { getSitePayloadClient } = await import('./payload-client')
  const payload = await getSitePayloadClient()
  const menu = await payload.findGlobal({
    slug: 'menu-settings',
    depth: 0,
    draft: false,
    overrideAccess: false,
  })
  if (menu._status !== 'published' || !menu.enabled) return null
  const resolved = withUseCaseLibraryMenu(menu)
  const pluginMenu = resolved.header.find((item) => item.href === PLUGINS_PATH)
  if (!pluginMenu) {
    const features = resolved.header.findIndex((item) => item.href === '/features')
    resolved.header.splice(features < 0 ? 1 : features + 1, 0, {
      label: 'Plugins',
      href: PLUGINS_PATH,
      children: [...PLUGINS_MENU_LINKS],
    })
  } else {
    const saved = pluginMenu.children ?? []
    pluginMenu.children = PLUGINS_MENU_LINKS.map((link) => ({
      ...link,
      ...saved.find((item) => item.href === link.href),
    }))
  }
  const product = resolved.footer?.find((column) => column.title.trim().toLowerCase() === 'product')
  if (product && !product.links?.some((link) => link.href === PLUGINS_PATH)) {
    const links = [...(product.links ?? [])]
    const features = links.findIndex((link) => link.href === '/features')
    links.splice(features < 0 ? links.length : features + 1, 0, {
      label: 'Plugins',
      href: PLUGINS_PATH,
    })
    product.links = links
  }
  const hasResources = resolved.header.some(
    (item) => /^resources$/i.test(item.label.trim()) || item.href === '/blog',
  )
  const header = resolved.header.map((item) => {
    if (!/^resources$/i.test(item.label.trim()) && item.href !== '/blog') return item
    const published = item.children ?? []
    const other = published.filter(
      (link) => !freeLibraryMenuLinks.some((free) => free.href === link.href),
    )
    const comparisonIndex = other.findIndex((link) => link.href.startsWith('/compare/'))
    if (!other.some((link) => link.href === '/compare') && comparisonIndex >= 0)
      other.splice(comparisonIndex, 0, { label: 'Comparisons', href: '/compare' })
    const libraryLinks = freeLibraryMenuLinks.map((link) => {
      const saved = published.find((existing) => existing.href === link.href)
      return {
        ...link,
        ...saved,
        label: link.href === MEMES_PATH ? link.label : (saved?.label ?? link.label),
      }
    })
    return { ...item, label: 'Resources', children: [...other, ...libraryLinks] }
  })
  if (!hasResources)
    header.push({
      label: 'Resources',
      href: '/blog',
      children: [
        { label: 'Blog', href: '/blog' },
        { label: 'Comparisons', href: '/compare' },
        ...freeLibraryMenuLinks,
      ],
    })
  return { ...menu, ...resolved, header }
})

const getSeo = cache(async (path: string): Promise<SeoConfig | undefined> => {
  const { getSitePayloadClient } = await import('./payload-client')
  const payload = await getSitePayloadClient()
  const { docs } = await payload.find({
    collection: 'seo-configs',
    locale: 'en',
    depth: 1,
    draft: false,
    overrideAccess: false,
    limit: 1,
    where: { and: [{ path: { equals: path } }, { _status: { equals: 'published' } }] },
  })
  const seo = docs[0]
  // Only retire exact defaults. Deliberate page and social overrides still win.
  if (path === '/' && seo) {
    const previousTitles = [
      'Noumi.ai | Trustworthy AI for Presales & Solution Consultants',
      'Noumi | Trustworthy AI for Presales & Solution Consultants',
      'Noumi.ai | Specialized AI for Expert Work & Project Delivery',
    ]
    const previousDescription =
      'Turn complex RFPs, meeting notes and product documents into compliance matrices, technical proposals and presentations with Noumi for presales teams.'
    return {
      ...seo,
      title: previousTitles.includes(seo.title?.trim() || '') ? '' : seo.title,
      description: seo.description?.trim() === previousDescription ? '' : seo.description,
      ogTitle: previousTitles.includes(seo.ogTitle?.trim() || '') ? '' : seo.ogTitle,
      ogDescription: seo.ogDescription?.trim() === previousDescription ? '' : seo.ogDescription,
    }
  }
  // Let the new feature metadata replace only the original CMS seed text.
  if (path !== '/features' || !seo) return seo
  const originalTitle = 'Noumi Features: Memory, Execution & Specialist Expertise'
  const originalDescription =
    'Three capabilities set Noumi apart: specialist-level expertise, full project fluency, and signature-level fluency — one AI workspace for complex sales work.'
  return {
    ...seo,
    title: seo.title === originalTitle ? '' : seo.title,
    description: seo.description === originalDescription ? '' : seo.description,
    ogTitle: seo.ogTitle === originalTitle ? '' : seo.ogTitle,
    ogDescription: seo.ogDescription === originalDescription ? '' : seo.ogDescription,
  }
})

// Replace only previously reviewed titles, leaving later CMS edits intact.
const blogSearchCopy: Record<string, { original: string; title: string; description?: string }> = {
  '/blog/ai-for-solution-engineers-learning-new-technology': {
    original: 'AI for Solutions Engineers: Learning New Tech on the Job',
    title: 'How Solution Engineers Learn New Tech with AI | Noumi',
  },
  '/blog/technical-proposal-format': {
    original: 'Technical Proposal Format: Structure, Template, Examples',
    title: 'Technical Proposal Format and Template | Noumi',
  },
  '/blog/how-to-build-a-poc-fast-with-ai': {
    original: 'How to Build a POC Fast with AI: A Step-by-Step Guide',
    title: 'Build a Proof of Concept with AI in 6 Steps | Noumi',
  },
  '/blog/agentic-workspace': {
    original: 'What Is an Agentic Workspace? The New Way Work Gets Done',
    title: 'How an Agentic Workspace Handles Tasks | Noumi',
  },
  '/blog/how-to-handle-technical-objections-in-sales-calls-with-ai': {
    original: 'How to Handle Technical Objections in Sales Calls with AI',
    title: 'Handling Technical Sales Objections with AI | Noumi',
    description:
      'Prepare for technical sales calls by researching the account, identifying constraints and planning questions. See the FAQ for handling technical objections.',
  },
  '/blog/how-to-prepare-for-a-technical-discovery-call-with-ai': {
    original: 'How to Prepare for a Technical Discovery Call with AI',
    title: 'Technical Discovery Call Preparation with AI | Noumi',
    description:
      'Prepare for a technical discovery call in six steps. Use AI to research the account, map stakeholders and plan questions about requirements and constraints.',
  },
}

export async function createManagedMetadata(
  options: Parameters<typeof defaults>[0] & { supersededImage?: string },
): Promise<Metadata> {
  const seo = await getSeo(options.pathname.replace(/\/+$/, '') || '/')
  const edited = {
    ...options,
    title: seo?.title?.trim() || options.title,
    description: seo?.description?.trim() || options.description,
  }
  const previous = options.pathname === '/security' ? 'Security & Compliance — Noumi' : undefined
  const oldSummary =
    options.pathname === '/security'
      ? 'How Noumi protects user data: infrastructure, isolation, encryption, and compliance.'
      : undefined
  if (edited.title === previous) edited.title = options.title
  if (edited.description === oldSummary) edited.description = options.description
  if (options.pathname.startsWith('/blog/')) {
    const original = edited.title
    if (original && !/\bnoumi\b/i.test(original) && original.length <= 52)
      edited.title = original + ' | Noumi'
    const fix = blogSearchCopy[options.pathname]
    if (fix && (original === fix.original || original === fix.original + ' | Noumi'))
      edited.title = fix.title
    if (fix?.description && edited.description.startsWith('Generic discovery calls waste'))
      edited.description = fix.description
  }
  const changedTitle = edited.title !== (seo?.title?.trim() || options.title)
  const changedSummary = edited.description !== (seo?.description?.trim() || options.description)
  if (!seo) return defaults(edited)
  const mediaUrl = typeof seo.image === 'object' ? seo.image?.url : undefined
  const image = seo.ogImageUrl?.trim() || mediaUrl
  const supersededImage = options.supersededImage
  const useReplacement =
    supersededImage &&
    (image === supersededImage || image === new URL(supersededImage, OFFICIAL_SITE_URL).href)
  const base = defaults({
    ...edited,
    image: useReplacement ? options.image : image || options.image,
  })
  const canonical = seo.canonical?.trim() || new URL(options.pathname, OFFICIAL_SITE_URL).href
  const title =
    changedTitle && seo.ogTitle === seo.title ? edited.title : seo.ogTitle?.trim() || edited.title
  const description =
    changedSummary && seo.ogDescription === seo.description
      ? edited.description
      : seo.ogDescription?.trim() || edited.description
  return {
    ...base,
    keywords: seo.keywords
      ?.split(',')
      .map((word) => word.trim())
      .filter(Boolean),
    alternates: { ...base.alternates, canonical },
    openGraph: { ...base.openGraph, title, description, url: canonical },
    twitter: { ...base.twitter, title, description },
    robots: { index: !seo.noIndex, follow: !seo.noFollow },
  }
}

export async function getManagedJsonLd(
  path: string,
  fallback?: object | null,
): Promise<object | null> {
  const seo = await getSeo(path)
  const jsonLd = seo?.jsonLd
  return jsonLd && typeof jsonLd === 'object' && Object.keys(jsonLd).length
    ? jsonLd
    : (fallback ?? null)
}
