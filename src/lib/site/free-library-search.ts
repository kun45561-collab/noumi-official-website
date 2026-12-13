// The catalogue is English. Preserve useful short identifiers (IT, AI, P1, C10).
function words(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(/\s+/).filter(Boolean)
}

// Only describe real formats and activities. Search does not turn a file into
// an upload service or advertise integrations it cannot deliver.
const equivalents = [
  ['poc', 'proof of concept'], ['sow', 'statement of work'], ['tco', 'total cost of ownership'],
  ['qbr', 'quarterly business review'], ['roi', 'return on investment'], ['uat', 'user acceptance test'],
  ['xlsx', 'excel', 'spreadsheet'], ['pptx', 'ppt', 'powerpoint', 'slides', 'deck'],
  ['handoff', 'hand off'], ['on premises', 'on prem', 'on premise'],
]

export function resourceIndex(fields: (string | null | undefined)[]) {
  const raw = words(fields.join(' '))
  const text = ' ' + raw.join(' ') + ' '
  const tokens = new Set(raw)
  if (tokens.has('docx')) tokens.add('word')
  for (const group of equivalents) {
    if (group.some((key) => text.includes(' ' + key + ' '))) {
      for (const token of words(group.join(' '))) tokens.add(token)
    }
  }
  return ' ' + [...tokens].join(' ') + ' '
}

const optional = new Set([
  'how', 'to', 'a', 'an', 'the', 'is', 'are', 'do', 'does', 'can', 'should', 'i', 'we',
  'my', 'our', 'in', 'for', 'from', 'of', 'on', 'with', 'and', 'before', 'what', 'which',
  'by', 'get', 'make', 'build', 'create', 'write', 'prepare', 'need', 'find', 'show', 'me',
])
const universal = new Set(['free', 'download', 'downloadable'])

export function resourceTerms(query: string) {
  const raw = words(query).filter((word) => !universal.has(word))
  const terms = raw.filter((word) => !optional.has(word))
  // When only function words remain (e.g. an acronym), retain the literal search.
  return [...new Set((terms.length ? terms : raw).map((word) => word
    .replace(/^(examples|templates|skills|diagrams|workbooks|questionnaires|answers|scores|fields|slides|deals|objections|vendors|steps|backwards|requirements)$/, (w) => w.slice(0, -1))
    .replace(/^handling$/, 'handl')
    .replace(/^handle$/, 'handl')))]
}

export function resourceMatches(haystack: string, terms: string[]) {
  // Short abbreviations must match whole words, so "AI" won't match "email".
  return terms.every((term) => haystack.includes(term.length < 3 ? ' ' + term + ' ' : term))
}

export function resourceScore(title: string, slug: string, terms: string[], type: string) {
  const heading = words(title)
  const path = slug.split('-')
  // A request for an editable template should favour a template over a related skill.
  const specific = terms.includes('skill') || terms.includes('ai')
    ? (type === 'skill' ? 3 : 0)
    : type === 'template' ? (terms.includes('template') ? 5 : 2) : 0
  return terms.reduce((total, term) => total + (heading.includes(term) ? 3 : path.includes(term) ? 2 :
    heading.some((word) => word.startsWith(term)) ? 1 : 0), specific)
}
