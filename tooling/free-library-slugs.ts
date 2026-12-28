import { renamedResources, resourceSlug } from '../src/lib/site/free-library-slugs'

type Entry = { title: string; slug?: string; searchTerms?: string; shareTitle?: string }

// Run before generating assets. Retain editorial overrides and never silently change a live URL.
export function prepareResourceSlugs<T extends Entry>(rows: T[], seen = new Set<string>()) {
  return rows.map((row) => {
    const slug = row.slug ?? resourceSlug(row.title)
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || Object.hasOwn(renamedResources, slug)) {
      throw new Error('Invalid or retired Free Library slug: ' + slug)
    }
    if (seen.has(slug)) throw new Error('Duplicate Free Library slug: ' + slug)
    // Reject already split possessives, even when the input bypassed the generator.
    // Standalone letters such as "S curve" are valid.
    if (/(?:^|-)s(?:-|$)/.test(slug)) {
      const text = [row.title, row.shareTitle, row.searchTerms].join(' ').toLowerCase()
      for (const [, owner] of text.matchAll(/([a-z0-9]+)['’]s\b/g)) {
        if (('-' + slug + '-').includes('-' + owner + '-s-')) {
          throw new Error('Split possessive in Free Library slug: ' + slug)
        }
      }
    }
    seen.add(slug)
    return { ...row, slug }
  })
}
