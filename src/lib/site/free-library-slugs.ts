// Keep the aliases outside the catalogue. Only canonical entries get cards and sitemap URLs.
export const renamedResources = {
  'executive-approval-brief-for-a-software-proposal': 'software-pilot-approval-brief',
  'gitlab-s-audit-event-streaming-migration-proposal':
    'gitlab-audit-event-streaming-migration-proposal',
  'gitlab-s-decision-to-index-code-on-demand': 'gitlab-decision-to-index-code-on-demand',
}

const aliases = Object.entries(renamedResources)
export const previousSlug = new Map(aliases.map(([old, current]) => [current, old]))

export function resourceSlug(title: string) {
  // Strip possessives while the apostrophe still distinguishes them from an actual letter S.
  return title
    .toLowerCase()
    .replace(/([a-z0-9])['’]s\b/g, '$1')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

// Support pasted legacy download names and links without indexing a second copy.
export function resolveResourceQuery(query: string) {
  if (!query.includes('-')) return query
  for (const [old, current] of aliases) query = query.replaceAll(old, current)
  return query
}
