import type { listingContext } from './free-library'
import { pathFor } from './free-library-paths'
import type { CardData } from '@/components/site/free-library/FreeLibraryControls'
import { rankResources, requestedFormats, resourceTerms } from './free-library-search'
import { resolveResourceQuery, resourceSlug } from './free-library-slugs'
import { resourcePage } from './free-library-pagination'

export type BrowseRow = CardData & {
  type: string
  section: string
  haystack: string
  extra: string
  topics: string
  formats: string
  alternatives?: string[]
}
export type BrowseFlags = { query: string; type: string; rawPage?: string | null }
export type VisibleCard = { slug: string; section: string; card: CardData; priority: boolean }
export type BrowseView = ReturnType<typeof selectCards>

// Rows are immutable for one catalogue version. Preserve the card object's
// identity across keystrokes so React.memo can reuse unchanged cards.
// Keep ranking text out of the public server-rendered card props.
const cardCache = new WeakMap<BrowseRow, CardData>()
function visibleCard(row: BrowseRow) {
  const previous = cardCache.get(row)
  if (previous) return previous
  const {
    alternatives: _alternatives,
    section: _section,
    haystack: _haystack,
    extra: _extra,
    topics: _topics,
    formats: _formats,
    type: _type,
    ...card
  } = row
  cardCache.set(row, card)
  return card
}

// A matching example can be a separate file. Keep ordinary cards on the
// original template or skill, and give format-specific searches a direct link.
function searchCard(row: BrowseRow, formats: Set<string>, example: boolean, exact?: string) {
  const card = visibleCard(row)
  if (!row.alternatives || (!example && !formats.size)) return card
  const extension = (path: string) => path.split('.').pop()!.toLowerCase()
  if (!example && card.download && formats.has(extension(card.download))) return card
  const file =
    exact ?? row.alternatives.find((path) => !formats.size || formats.has(extension(path)))
  if (!file) return card
  const format = extension(file).toUpperCase()
  return { ...card, format, download: file, downloadLabel: 'Download ' + format + ' example' }
}

// A saved filename names one physical file. Resolve it before interpreting
// words such as "map" or "review" as requests for a different resource.
function savedFile(rows: BrowseRow[], query: string) {
  const file = /(?:^|[\s("'“/])([a-z0-9][a-z0-9_-]*\.[a-z0-9]{2,16})(?=$|[\s).,!"'”?])/.exec(
    query,
  )?.[1]
  if (!file) return
  for (const row of rows) {
    if (row.download?.toLowerCase().endsWith('/' + file)) return { row }
    const alternative = row.alternatives?.find((path) => {
      const name = path.slice(path.lastIndexOf('/') + 1).toLowerCase()
      return (/^example(?:-\d+)?\./.test(name) ? row.slug + '-' + name : name) === file
    })
    if (alternative) return { row, alternative }
  }
  // A filename with a different extension is still a request for that
  // document. Never reinterpret its words as a search for unrelated files.
  if (/[-_]/.test(file)) return null
}

const suggestedSearches: Record<string, string[]> = {
  'discovery-qualification': ['Discovery', 'Interview', 'Questions', 'Research'],
  'demo-storytelling': ['Demo', 'Script', 'Presentation', 'Story'],
  'poc-pov': ['PoC', 'Pilot', 'Success criteria', 'Action plan'],
  'architecture-diagrams': ['Architecture', 'Diagram', 'Azure', 'AWS'],
  'integration-api-migration': ['API', 'Integration', 'Migration', 'SSO'],
  'business-case-roi': ['ROI', 'Cost', 'Pricing', 'Budget'],
  'proposal-sow-handoff': ['Proposal', 'SOW', 'Handoff', 'Agreement'],
  'competitive-battlecards': ['Competitor', 'Battlecard', 'Comparison', 'Vendor'],
  'presales-ops-qbr': ['QBR', 'Pipeline', 'Presales', 'Review'],
  'rfp-security-compliance': ['RFP', 'Security', 'DPA', 'Compliance'],
}

// A suggestion depends only on the current catalogue, stage and collection.
// Keep visitor queries out of the cache, and return a fresh list to the caller.
const suggestionsByIndex = new WeakMap<BrowseRow[], Map<string, string[]>>()
function alternativesFor(stage: string, preset: string, rows: BrowseRow[]) {
  let cache = suggestionsByIndex.get(rows)
  if (!cache) {
    cache = new Map()
    suggestionsByIndex.set(rows, cache)
  }
  const key = JSON.stringify([stage, preset])
  const cached = cache.get(key)
  if (cached) return cached.slice()
  const topics = suggestedSearches[stage] ?? ['RFP', 'Security', 'DPA', 'PoC']
  const suggestions = topics.filter((topic) =>
    rankResources(rows, resourceTerms(topic), preset).some((row) => !stage || row.stage === stage),
  )
  if (cache.size < 64) cache.set(key, suggestions)
  return suggestions.slice()
}

// Used both for the server's first paint and for later changes in the browser.
// Ranking and the stage counters always refer to the whole catalogue.
export function selectCards(rows: BrowseRow[], flags: BrowseFlags, preset: string, stage: string) {
  const query = resolveResourceQuery(flags.query.trim().toLowerCase().replace(/\s+/g, ' '))
  const terms = resourceTerms(query)
  const filtered = terms.length > 0 || flags.type !== preset
  const saved = terms[0]?.startsWith('!') ? undefined : savedFile(rows, query)
  // A copied name can include hyphens or spaces, even inside a question.
  // Keep the subject separate from qualifiers such as "as a PDF".
  const formats = requestedFormats(terms)
  const phrase = '-' + resourceSlug(query) + '-'
  const identified =
    saved === undefined && !terms[0]?.startsWith('!') && (query.includes('-') || formats.size > 0)
      ? rows.filter(
          (row) =>
            phrase.includes('-' + row.slug + '-') && !query.includes(row.title.toLowerCase()),
        )
      : []
  const named = identified.reduce<BrowseRow | undefined>(
    (best, row) => (!best || row.slug.length > best.slug.length ? row : best),
    undefined,
  )
  const edition =
    named &&
    phrase
      .replace('-' + named.slug + '-', '-')
      .replace(/-/g, ' ')
      .trim()
  const ranked =
    saved === null
      ? []
      : saved
        ? rankResources([saved.row], [], flags.type)
        : rankResources(rows, terms, flags.type)
  // Preserve additional relevant suggestions when the intended document
  // already ranks first. Never substitute another resource for a missing file.
  const specific =
    named && rankResources([named], resourceTerms(named.title + ' ' + edition), flags.type)
  const matches =
    named && specific && (!specific.length || query.startsWith(named.slug) || ranked[0] !== named)
      ? specific
      : ranked
  const counts: Record<string, number> = {}
  for (const { stage: key } of matches) counts[key] = (counts[key] || 0) + 1
  const group = stage ? matches.filter((row) => row.stage === stage) : matches
  const range = resourcePage(flags.rawPage, group.length)
  const selection = stage && !filtered ? group : group.slice(range.start, range.end)
  // Most cards share exactly the same qualifier. Parse it once per selection.
  // Whitespace and case can matter before resourceTerms normalizes a question.
  let sharedParts = query === flags.query ? terms : undefined
  const forQuery = (row: BrowseRow) => {
    if (!row.alternatives) return visibleCard(row)
    if (saved)
      return saved.alternative
        ? searchCard(row, formats, true, saved.alternative)
        : visibleCard(row)
    // A skill about PDF forms is delivered as a ZIP. Only an explicit
    // request outside its name should select the worked example.
    const title = row.title.toLowerCase().replace(/\s+/g, ' ')
    const qualifier = edition ?? query.replace(title, '').replace(row.slug, '').trim()
    if (!qualifier) return visibleCard(row)
    const parts =
      qualifier === query ? (sharedParts ??= resourceTerms(query)) : resourceTerms(qualifier)
    const example =
      parts.some((term) => term === 'example' || term === 'sample') ||
      /\bworked (?:analysis|brief)\b/.test(qualifier)
    const useExample =
      example && !parts.some((term) => /^(?:blank|empty|unfilled|original)$/.test(term))
    // If the visitor asks for the original, keep the archive with the actual
    // templates. Its separately downloadable worked example can use the same
    // file type as one of the originals inside the ZIP.
    if (
      !useExample &&
      row.format === 'ZIP' &&
      parts.some((term) =>
        /^(?:originals?|blank|editable|unfilled|fillable|templates?|packs?|archives?)$/.test(term),
      )
    )
      return visibleCard(row)
    const wanted = qualifier === query ? formats : requestedFormats(parts)
    if (!terms[0]?.startsWith('exclude:')) return searchCard(row, wanted, useExample)
    const allowed = row.formats
      .trim()
      .split(/\s+/)
      .filter(
        (format) => !terms.includes('exclude:' + format) && (!wanted.size || wanted.has(format)),
      )
    return searchCard(row, new Set(allowed), useExample)
  }
  const cards: VisibleCard[] = selection.map((row, i) => ({
    slug: row.slug,
    card: forQuery(row),
    section: row.section,
    priority: !!stage && i < 3,
  }))
  const suggestions = group.length ? undefined : alternativesFor(stage, preset, rows)
  return {
    ...range,
    ...flags,
    filtered,
    counts,
    cards,
    suggestions,
    total: matches.length,
    count: group.length,
  }
}

export type ListingContext = ReturnType<typeof listingContext>
export type ListingPage = ListingContext['base']

export function listingGraph(
  context: ListingContext,
  info: ListingPage,
  home: boolean,
  list: readonly { slug: string; title: string }[],
) {
  const id = info.canonical
  const groups = home ? context.stages : []
  const graph = [
    ...context.entities,
    {
      '@type': 'CollectionPage',
      '@id': id + '#webpage',
      url: id,
      name: info.heading,
      description: info.description,
      ...context.site,
      primaryImageOfPage: { '@type': 'ImageObject', url: context.image },
      breadcrumb: { '@id': id + '#breadcrumb' },
      mainEntity: { '@id': id + '#resources' },
      ...(groups.length ? { mentions: { '@id': id + '#stages' } } : {}),
    },
    { '@type': 'BreadcrumbList', '@id': id + '#breadcrumb', itemListElement: context.trail },
    ...(groups.length
      ? [
          {
            '@type': 'ItemList',
            '@id': id + '#stages',
            numberOfItems: groups.length,
            itemListElement: groups.map((group, i) => ({
              '@type': 'ListItem',
              position: i + 1,
              ...group,
            })),
          },
        ]
      : []),
    {
      '@type': 'ItemList',
      '@id': id + '#resources',
      numberOfItems: list.length,
      itemListElement: list.map((card, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: card.title,
        url: new URL(pathFor(card.slug), id).href,
      })),
    },
  ]
  return { '@context': 'https://schema.org', '@graph': graph }
}
