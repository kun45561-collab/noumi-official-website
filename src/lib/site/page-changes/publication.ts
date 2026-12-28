import { libraryPath } from '../usecase-library-routes'
import type { Publication } from './ledger'

// Confirm the actual public page first, followed by affected listing pages.
export function publicationFor(
  target: string,
  doc: { slug?: unknown; path?: unknown },
  mcp: boolean,
): Publication {
  const slug = typeof doc?.slug === 'string' ? doc.slug : ''
  const routes: Record<string, string[]> = {
    'blog-posts': ['/blog/' + slug, '/blog'],
    'whats-new': ['/blog/whats-new/' + slug, '/blog/whats-new'],
    'compare-pages': ['/compare/' + slug, '/compare'],
    'feature-pages': ['/features/' + slug, '/features'],
    'use-case-pages': ['/use-cases/' + slug, '/use-cases-library'],
    'use-case-library-entries': [libraryPath(slug), '/use-cases-library'],
    'seo-configs': typeof doc?.path === 'string' ? [doc.path] : [],
    'friendly-links': ['/links'],
    'faq-items': ['/faqs'],
    'faq-page': ['/faqs'],
    'use-cases-page': ['/use-cases-library'],
    'site-settings': ['/'],
  }
  return {
    source: mcp ? 'mcp' : 'cms',
    paths: routes[target] ?? (target.endsWith('-page') ? ['/' + target.slice(0, -5)] : []),
  }
}
