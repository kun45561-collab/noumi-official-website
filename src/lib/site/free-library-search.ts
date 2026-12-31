// The catalogue is English. Preserve useful short identifiers (IT, AI, P1, C10).
function words(value: string) {
  return value
    .toLowerCase()
    .replace(/n['’]t\b/g, '')
    .replace(/['’]s\b/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
}

// Only describe real formats and activities. Search does not turn a file into
// an upload service or advertise integrations it cannot deliver.
const equivalents = [
  ['poc', 'proof of concept'],
  ['sow', 'statement of work'],
  ['tco', 'total cost of ownership'],
  ['qbr', 'quarterly business review'],
  ['roi', 'return on investment'],
  ['uat', 'user acceptance test'],
  ['xlsx', 'excel', 'spreadsheet'],
  ['pptx', 'ppt', 'powerpoint', 'slides', 'deck'],
  ['handoff', 'hand off'],
  ['on premises', 'on prem', 'on premise'],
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
  'how',
  'to',
  'a',
  'an',
  'the',
  'is',
  'are',
  'do',
  'does',
  'can',
  'should',
  'i',
  'we',
  'my',
  'our',
  'in',
  'for',
  'from',
  'of',
  'on',
  'with',
  'and',
  'before',
  'what',
  'which',
  'by',
  'get',
  'make',
  'build',
  'create',
  'write',
  'prepare',
  'need',
  'find',
  'show',
  'me',
])
const universal = new Set(['free', 'download', 'downloadable'])

export function needsAnotherTool(query: string) {
  const q = query
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
  if (
    /^(?:(?:can|could|will|would) you |please )?(?:generate|write|produce|build|create|draft|prepare) (?:a |an |my |our )?(?:custom|customized|customised|personalized|personalised)\b.*\b(?:for me|for us|here|now|online|this site)\b/.test(
      q,
    )
  )
    return true
  // A request to run a task inside a browser needs an application. Instructions
  // or a downloadable file for the same task are supported by the library.
  // "A web app that writes ..." and "an app to write ..." ask for
  // the same service. Keep requests for descriptions of apps searchable.
  const app =
    /\b(?:(?:web|online|browser|web based|browser based|cloud) (?:app(?:lication)?|tool|service|generator)|(?:app(?:lication)?|tool|service) (?:that|which|to))\b/.test(
      q,
    )
  const inBrowser =
    app ||
    /\b(web app|browser tool|instantly|immediate(?:ly)?|right now|here|online|(?:your|this|the) (?:page|site|website|app)|without install\w*)\b/.test(
      q,
    )
  const operation =
    /\b(upload|paste|generat(?:e|or)|turns?|auto fill|fill (?:in|out|my|our)|answers?|process|create)\b/.test(
      q,
    )
  const personal = /\b(personal|family|homework|letters|typing|word processor)\b/.test(q)
  const shopping =
    /\b(buy|recommendation|recommend|purchase|choose|pick|which|app|software)\b/.test(q)
  // A source document can also have an extension. It is not a request for
  // a download when the reader explicitly asks this site to process it.
  const reference =
    /\b(guides?|tutorials?|instructions|how to|examples?|samples?|checklists?|worksheets?|skills?)\b/.test(
      q,
    )
  const direct =
    /\b(?:can|could|will|would) (?:you|(?:your|this) (?:page|site|website|app))\b/.test(q)
  const suppliesInput =
    /\b(?:upload(?:ing|ed)?|past(?:e|ed|ing)|attach(?:ing|ed)?|drop(?:ping|ped)?|submit(?:ting|ted)?)\b/.test(
      q,
    )
  const wantsOutput =
    /\b(?:(?:generat|creat|writ|summari[sz]|analy[sz]|compil|compar|rewrit|produc|calculat|comput|estimat|allocat|evaluat|prepar|automat|complet|optimi[zs]|customi[sz]|condens|resiz)(?:es?|ing|or)|(?:draft|extract|convert|auto fill|fill|turn|answer|check|review|build|transform|parse|score|make|run|count|audit|design|plan|assess|edit|fix|format|price|merge|model|budget|export|split|complete)(?:s|ing)?|process(?:es|ing)?)\b/.test(
      q,
    )
  // "Create a checklist here" asks for an action. "Guide to creating
  // checklists" and "download a checklist" ask for existing documents.
  const instructions =
    /\b(?:guide|tutorial|instructions|steps|example|sample|tips) (?:to|for|on|of|showing)|\bhow (?:to|do i|can i)\b/.test(
      q,
    )
  // "Write a reply for me now" also asks for work, even when the
  // reader doesn't mention a website. A how-to or file lookup stays a search.
  if (
    !instructions &&
    !reference &&
    /\b(?:online|web|browser) (?:\w+ ){0,4}(?:calculator|generator|converter|builder)\b/.test(q)
  )
    return true
  // "Email my bid to the buyer" needs a delivery service. Keep email
  // templates, examples and questions about submitting a bid searchable.
  const delivery = /\b(send|e ?mail|forward|submit|deliver|share|sign|publish|post)\b/.exec(q)
  if (delivery && !instructions && !/\b(?:find|show|locate|where|download)\b/.test(q)) {
    const preceding = q.slice(0, delivery.index).trim()
    const object = q.slice(delivery.index + delivery[0].length).trim()
    const handoff = /^(?:please|help me|i need you to|i want you to)?$/.test(preceding)
    const upload = suppliesInput && /\b(?:upload|attach|paste|drop)\w*\b/.test(q)
    const ownFile = /^(?:my|our|this|that|it|the attached|the uploaded)\b/.test(object)
    const recipient =
      /\b(?:for (?:me|us)|on (?:my|our) behalf|to (?:the|this|my|our|a|an) (?:\w+ ){0,2}(?:buyer|client|customer|committee|recipient|vendor|team|manager|portal|contact|partner)s?)\b/.test(
        object,
      )
    const lookup =
      /\b(?:templates?|examples?|samples?|guides?|skills?|tutorials?|instructions)\b/.test(q)
    if ((direct || handoff || upload || inBrowser) && (ownFile || (recipient && !lookup)))
      return true
  }
  const command =
    /^(?:please |could you |can you |will you |would you |help me )?(?:create|generate|make|compute|calculate|estimate|write|draft|prepare|analy[sz]e|summari[sz]e|fill|complete|convert|build|turn|rewrite|compare|check|review|process|evaluate|edit|format|price|extract|produce|score|answer|auto fill|design|allocate|transform|audit|parse)\b/.test(
      q,
    )
  const immediate =
    /\b(?:now|for me|for us|on demand|automatically|here|online|in (?:my|this|the) browser|from (?:my|our)|using (?:my|our))\b/.test(
      q,
    )
  const lookup =
    /\b(?:templates?|examples?|tutorials?|guides?|samples?|downloads?|how to|skills?|instructions)\b/.test(
      q,
    )
  if (
    command &&
    immediate &&
    !instructions &&
    (!lookup || /\b(?:for me|for us|now|right here)\b/.test(q))
  )
    return true
  const run = direct || inBrowser || (suppliesInput && /\b(?:can i|let me)\b/.test(q))
  const findFile = /\b(?:download|locate|find|show|browse|link|where)\b/.test(q)
  if (
    run &&
    !instructions &&
    !findFile &&
    (suppliesInput ||
      (wantsOutput && (direct || /\b(?:my|our|me|here|online|automatically|instantly)\b/.test(q))))
  )
    return true
  if (
    app &&
    wantsOutput &&
    (!reference || /\b(?:app(?:lication)?|tool|service) (?:to|that|which|for)\b/.test(q))
  )
    return true
  if (!reference || /\b(?:web app|browser tool) to\b/.test(q)) {
    if (
      suppliesInput &&
      (inBrowser || direct || (wantsOutput && /\b(?:my|our|then|and|after|when)\b/.test(q)))
    )
      return true
    if (
      (direct || inBrowser) &&
      wantsOutput &&
      /\b(my|our|me|online|automatically|web app|browser tool|right now|instantly|(?:your|this) (?:page|site|website|app))\b/.test(
        q,
      )
    )
      return true
  }
  const file = reference || /\b(templates?|xlsx|zip|docx|pdf|pptx|downloads?)\b/.test(q)
  if (file) return false
  if (inBrowser && operation && /\b(my|our|paste|upload|turns?|generat(?:e|or))\b/.test(q))
    return true
  return personal && shopping && !/\bguides?\b/.test(q)
}

export function resourceTerms(query: string) {
  if (needsAnotherTool(query)) return [unsupported]
  // Interpret a verb or possessive before normalization removes its context.
  const ordinaryWord =
    /\bword\s+(?:an?|the|this|my|our|their|it|these|that|each)\b|(?:['’]s|s['’]|\btheir|\bhis|\bher|\bmy)\s+word\b/i.test(
      query,
    ) && !/\b(?:microsoft|in|as)\s+word\b/i.test(query)
  const excluded = new Set<string>()
  const text = query
    .toLowerCase()
    .replace(
      /\b(?:not|except|excluding|rather than|instead of|without|no)\s+(?:(?:an?|the|microsoft)\s+)*(?:\.)?([a-z0-9]+)\b/g,
      (phrase, term: string) => {
        const format = formatNames.get(term)
        if (!format) return phrase
        excluded.add('exclude:' + format)
        return ' '
      },
    )
    .replace(
      /\b(?:that |which )?(?:i|we|you) (?:can|could) (?:edit|modify|customi[sz]e)\b/g,
      'editable',
    )
    .replace(
      /\b(?:not|except|excluding|rather than|instead of|without|no)\s+(?:(?:an?|the|worked|filled[- ](?:in|out))\s+)*(?:examples?|samples?)\b/g,
      'original',
    )
    .replace(
      /\b(?:pre[- ]?filled|filled[- ](?:in|out)|completed)\s+(?:versions?|forms?|cop(?:y|ies)|samples?|examples?|templates?|workbooks?|worksheets?|documents?|files?)\b/g,
      'example',
    )
    .replace(
      /\b(pdf|form|template|sheet|workbook|worksheet|document|file|copy|version)\s+(?:that\s+)?(?:i|we|you)\s+can\s+fill\s+(?:in|out)\b/g,
      '$1 editable',
    )
  // A dotted extension or an explicit edition at the end of a title
  // describes the download. Keep topic searches like "CSV import" intact.
  if (
    /(?:^|\s)\.(?:csv|tsv|rtf|ods|odt|odp|doc|xls|pages|exe|xlsm|docm|pptm)\b|\s(?:csv|tsv|rtf|ods|odt|odp)\s*[?.!]*$/.test(
      text,
    )
  )
    return ['!unavailable-format!']
  // An import from CSV can be discussed in a Word proposal. A requested
  // CSV download needs an actual CSV file.
  if (
    /\b(?:as|in|download|export to)\s+(?:(?:an?|the)\s+)?\.?(?:csv|rtf|odt|ods|odp|tsv)\b|\b(?:csv|rtf|odt|ods|odp|tsv) (?:download|version)\b|\b(?:template|worksheet|response|workbook|example) (?:csv|rtf|odt|ods|odp|tsv) format\b/.test(
      text,
    )
  )
    return ['!unavailable-format!']
  // Do not turn a non-empty query in a different script into "show all".
  if (/[^\x00-\x7F]/.test(text) && !/[a-z0-9]/.test(text) && /\p{L}/u.test(text))
    return ['!unmatched-script!']
  const raw = words(text).filter(
    (word) => !universal.has(word) && !(ordinaryWord && word === 'word'),
  )
  const terms = raw.filter((word) => !optional.has(word))
  // When only function words remain (e.g. an acronym), retain the literal search.
  return [
    ...excluded,
    ...new Set(
      (terms.length ? terms : raw).map((word) =>
        word
          .replace(
            /^([a-z]+[ai]bles|examples|guides|templates|skills|diagrams|workbooks|questionnaires|answers|scores|fields|slides|deals|objections|vendors|steps|backwards|requirements)$/,
            (w) => w.slice(0, -1),
          )
          .replace(/^handling$/, 'handl')
          .replace(/^handle$/, 'handl'),
      ),
    ),
  ]
}

// Anchor each term at a word boundary. Keep prefix search while typing,
// but match codes and words with alternate meanings as complete tokens.
function literalMatcher(terms: string[]) {
  const needles = terms.map((term) => {
    const whole = term.length < 3 || /\d/.test(term) || exactTerms.has(term)
    return ' ' + term + (whole ? ' ' : '')
  })
  return (haystack: string) => needles.every((needle) => haystack.includes(needle))
}

export function resourceMatches(haystack: string, terms: string[]) {
  return literalMatcher(terms)(haystack)
}

export function resourceScore(title: string, slug: string, terms: string[], type: string) {
  return scoreWords(words(title), slug.split('-'), terms, type)
}

// Only catalogue text is reused across queries, never query terms or scores.
const scoringWords = new WeakMap<SearchEntry, { heading: string[]; path: string[] }>()
function scoreFor(row: SearchEntry, terms: string[], type: string) {
  let labels = scoringWords.get(row)
  if (!labels) {
    labels = { heading: words(row.title), path: row.slug.split('-') }
    scoringWords.set(row, labels)
  }
  return scoreWords(labels.heading, labels.path, terms, type)
}

function scoreWords(heading: string[], path: string[], terms: string[], type: string) {
  // A request for an editable template should favour a template over a related skill.
  const specific =
    terms.includes('skill') || terms.includes('ai')
      ? type === 'skill'
        ? 3
        : 0
      : type === 'template'
        ? terms.includes('template')
          ? 5
          : 2
        : 0
  return terms.reduce(
    (total, term) =>
      total +
      (heading.includes(term)
        ? 3
        : path.includes(term)
          ? 2
          : heading.some((word) => word.startsWith(term))
            ? 1
            : 0),
    specific,
  )
}

// Keep the existing Templates collection inclusive of reference guides.
export function matchesResourceType(kind: string, filter: string) {
  return !filter || kind === filter || (filter === 'template' && kind === 'guide')
}

// Use the same normalized vocabulary across short and conversational queries.
// Keep short codes, product names and numbers intact. Use the same result set
// for the cards, stage counts, and the server-rendered ordered list.
const questionWords = new Set([
  'this',
  'that',
  'about',
  'then',
  'any',
  'there',
  'their',
  'its',
  'has',
  'have',
  'would',
  'could',
  'will',
  'must',
  'was',
  'were',
  'be',
  'who',
  'when',
  'where',
  'why',
  'you',
  'your',
  'they',
  'our',
  'or',
  'as',
  'so',
  'it',
  'at',
  'an',
  'into',
  'after',
  'not',
  'us',
  'want',
  'may',
  'if',
  'yet',
  'already',
  'been',
  'had',
  'more',
  'first',
  'each',
  'one',
  'both',
  'some',
  'many',
  'enough',
  'even',
  'much',
  'tell',
  'did',
  'another',
  'up',
  'these',
  'those',
  'own',
  'anyone',
  'right',
  'still',
  'anything',
  'everyone',
  'only',
  'them',
  'now',
  'just',
  'here',
  'exactly',
  're',
  'ours',
  'actually',
  'without',
  'based',
  'using',
  'under',
  'over',
  'well',
  'please',
  'also',
  'other',
  'll',
  've',
  'got',
  'go',
  'out',
  'across',
  'during',
  'goes',
])

function rootWord(w: string) {
  if (w.length <= 3 || /\d/.test(w)) return w
  const word = w
    .replace(/(ment|ments)$/, (m) => (w.length > 8 ? '' : m))
    .replace(/([^aeiou])ies$/, '$1y')
    .replace(/(ss|sh|ch|x)es$/, '$1')
    .replace(/([^siu])s$/, '$1')
  if (word.length <= 4) return word
  const stem = word
    .replace(/(ent|ant)ly$/, '$1')
    .replace(/iz(?:ation|ed|ing)$/, 'iz')
    .replace(/ifi(?:cation|ed|es)$/, 'ify')
    .replace(/(.{3})(?:ing|ed)$/, '$1')
    .replace(/([glmntp])\1$/, '$1')
  return stem.length > 4 ? stem.replace(/e$/, '') : stem
}

function roots(text: string) {
  return [
    ...new Set(
      words(text)
        .filter((w) => !optional.has(w) && !questionWords.has(w))
        .map(rootWord),
    ),
  ]
}

// A compact set of words from the visible article, never a list of test queries.
export function articleTerms(text: string, index: string) {
  const known = new Set(roots(index))
  return roots(text)
    .filter((word) => !known.has(word))
    .join(' ')
}

type SearchEntry = {
  slug: string
  type: string
  haystack: string
  extra: string
  title: string
  topics?: string
  formats: string
}
const unsupported = '!unsupported-operation!'
const exactTerms = new Set(['client', 'customer', 'late', 'delay', 'overdue'])
const relatedWords = new Map<string, Set<string>>()
// Spelled-out quantities can refer to digits. Explicit numeric identifiers
// must still match literally, so these aliases only work in one direction.
const counts = 'zero one two three four five six seven eight nine ten eleven twelve'.split(' ')
counts.forEach((word, i) => relatedWords.set(rootWord(word), new Set([String(i)])))

for (const group of [
  'client customer buyer',
  'late delay overdue',
  'handoff handover',
  'deadline date due',
  'price pricing fee charges amount cost',
  'expenditure cost spend budget',
  'benefit saving gain value',
  'worksheet spreadsheet excel xlsx sheet workbook',
  'editable blank template form',
  'checklist check',
  'guide guidance instructions tutorial',
  'skill agent',
  'issue exception deviation',
  'discovery interview call',
  'renewal renew',
  'annual annually yearly',
  'request change amendment',
  'condition conditional',
  'fresh freshness latency delay',
  'fresh recent recency',
  'estimate estimation',
  'handoff submission submit',
  'approve approval approved',
  'signoff acceptance accepted',
  'verify verification confirm validate validation',
  'test tests testing qa',
  'duration time length long',
  'hour hours hourly',
  'include included inclusion',
  'cite citation reference',
  'requirement specification',
  'replied reply permission consent',
  'compare comparison reconcile reconciliation',
  'setup configuration',
  'coverage scope boundary',
  'service feature capability',
  'claim promise commitment',
  'pursuit bid',
  'pilot trial poc',
  'change modification edit update revision',
  'proof evidence demonstrate',
  'baseline original governing',
  'design architecture',
  'contract agreement',
  'worksheet register log',
  'outside exclusion extra',
  'additional extra add',
  'decision decide choice',
  'justification justify',
  'transfer redistribute move borrow',
  'findings notes minutes',
  'schedule planning plan',
  'section paragraph heading',
  'ask question',
  'build development',
  'break split breakdown',
  'management executive leadership',
  'outage downtime',
  'purchase buy',
  'charge charging billed invoice',
  'hold retention retain withheld',
  'sole only',
  'shortfall short',
  'miss gap missing omission',
  'loss lost excluded delete remove',
  'evidence supporting support',
  'disagree conflict disagreement',
  'summary overview',
  'letter cover',
  'quality review check',
  'delivery implementation rollout',
  'proposal offer bid tender',
  'workshop demo presentation',
  'first opening',
  'staff team people',
  'ready readiness',
  'write draft writing',
  'request requirements',
  'migration cutover',
  'source documentation document record',
  'send submit',
  'availability uptime',
  'delay wait',
  'followup follow',
  'charge quote',
  'turn convert',
  'measure measurement',
  'revise revision',
  'enterprise business',
  'phase milestone stage',
  'costs pricing',
  'extension extend adjustment',
  'client customer',
  'offer quotation quote',
  'determine identify detect',
  'seat license user',
  'workflow process flowchart',
  'begin start proceed commence',
  'disconnect unplug',
  'message communication correspondence',
  'status update',
  'photo photograph',
  'deadline cutoff',
  'score rate rating',
  'request ask',
  'bidder vendor supplier',
  'qualify eligible eligibility',
  'previous prior earlier',
  'bid response submission',
]) {
  const variants = roots(group)
  for (const word of variants) {
    const related = relatedWords.get(word) || new Set<string>()
    for (const alias of variants) if (alias !== word) related.add(alias)
    relatedWords.set(word, related)
  }
}

// Each catalogue word points to pairs of row position and relevance.
// Only rows containing that word take up space in its list.
// Only catalogue terms are indexed. Query text is never added to the index.
type Vocabulary = {
  columns: Map<string, number[]>
  normalized: Map<string, string>
  ready: Uint8Array
}
const titleWeight = 3
const aliasDiscount = 0.49
const vocabularies = new WeakMap<SearchEntry[], Vocabulary>()
function vocabularyFor(rows: SearchEntry[]) {
  let index = vocabularies.get(rows)
  if (!index) {
    index = { columns: new Map(), normalized: new Map(), ready: new Uint8Array(rows.length) }
    vocabularies.set(rows, index)
  }
  return index
}

function indexRow(row: SearchEntry, position: number, index: Vocabulary) {
  if (index.ready[position]) return
  const { normalized, columns } = index
  function record(term: string, level: number) {
    const weights = columns.get(term)
    if (!weights) columns.set(term, [position, level])
    else if (weights[weights.length - 2] === position) weights[weights.length - 1] = level
    else weights.push(position, level)
  }
  function recordText(source: string, level: number) {
    for (const word of words(source)) {
      if (optional.has(word) || questionWords.has(word)) continue
      let value = normalized.get(word)
      if (!value) {
        value = rootWord(word)
        normalized.set(word, value)
      }
      record(value, level)
    }
  }
  // Highest priority field wins when the same word appears more than once.
  for (const term of row.extra.split(' ')) record(term, 0.9)
  recordText(row.haystack, 1.35)
  recordText(row.topics || '', 2.7)
  // A heading can use the short form of a full document name.
  recordText(resourceIndex([row.title]), titleWeight)
  index.ready[position] = 1
}

export function prepareTerms(rows: SearchEntry[], start: number, count: number) {
  const end = Math.min(start + count, rows.length)
  const index = vocabularyFor(rows)
  for (let i = start; i < end; i++) indexRow(rows[i], i, index)
  return end
}

// Never infer the available downloads from a title, preview or a mention in
// a document. Keep format filtering identical for the page and the live grid.
const formatNames = new Map([
  ['docx', 'docx'],
  ['xlsx', 'xlsx'],
  ['pdf', 'pdf'],
  ['pptx', 'pptx'],
  ['zip', 'zip'],
  ['word', 'docx'],
  ['excel', 'xlsx'],
  ['powerpoint', 'pptx'],
  ['ppt', 'pptx'],
  ['spreadsheet', 'xlsx'],
  ['spreadsheets', 'xlsx'],
  ['workbook', 'xlsx'],
  ['deck', 'pptx'],
  ['slideshow', 'pptx'],
  ['slide', 'pptx'],
])

// Distinguish the file the reader needs from the subject of a guide.
function fileType(term: string, next?: string) {
  if (
    term === 'word' &&
    /^(?:count|limit|processor|length|choice|processing|budget|cap)$/.test(next ?? '')
  )
    return
  if (term === 'pdf' && /^(?:export|references?|pagination|pages?)$/.test(next ?? '')) return
  return formatNames.get(term)
}

const headings = new WeakMap<SearchEntry, string>()
const slugs = new WeakMap<SearchEntry, string>()
function headingKey(row: SearchEntry) {
  return normalizedKey(row, headings, row.title)
}

function normalizedKey(row: SearchEntry, cache: WeakMap<SearchEntry, string>, source: string) {
  let text = cache.get(row)
  if (text === undefined) {
    text = resourceTerms(source).join(' ')
    cache.set(row, text)
  }
  return text
}

export function requestedFormats(terms: string[]) {
  const requested = new Set<string>()
  terms.forEach((term, i) => {
    if (term === 'pdf' && /^files?$/.test(terms[i + 1]) && /^(?:review|check)$/.test(terms[i + 2]))
      return
    const format = fileType(term, terms[i + 1])
    if (format) requested.add(format)
  })
  return requested
}

// Contents of the template/ folder in the original ZIPs. The separate
// Noumi example may use an entirely different format from the source.
const bundledTemplates: Record<string, string> = {
  'ai-security-review-checklist': 'xlsx',
  'azure-ai-landing-zone-readiness-checklist': 'xlsx',
  'azure-and-aks-production-readiness-checklists': 'xlsx',
  'azure-finops-cost-optimization-checklist': 'xlsx',
  'azure-landing-zone-architecture-review-checklist': 'xlsx',
  'azure-well-architected-technical-review-checklist': 'xlsx',
  'fedramp-responsibility-matrix-and-ssp-templates': 'xlsx',
  'gdpr-data-processing-agreement': 'docx',
  'hipaa-business-associate-agreement-template': 'docx',
  'microsoft-entra-sso-and-scim-provisioning-guide': 'xlsx',
  'saas-pilot-and-design-partner-agreements': 'docx',
  'saas-service-level-agreement-template': 'docx',
  'services-agreement-sow-and-mutual-nda-pack': 'docx',
}

function originalPack(row: SearchEntry) {
  return row.type !== 'skill' && row.formats.includes(' zip ')
}

export function rankResources<T extends SearchEntry>(
  rows: T[],
  terms: string[],
  type: string,
): T[] {
  if (!terms.length) return type ? rows.filter((row) => matchesResourceType(row.type, type)) : rows
  if (
    terms[0] === unsupported ||
    terms[0] === '!unavailable-format!' ||
    terms[0] === '!unmatched-script!'
  )
    return []
  if (terms[0]?.startsWith('exclude:')) {
    // One resource can offer several files. Excluding the example
    // must not hide the original, or vice versa.
    const rejected = new Set(
      terms.filter((term) => term.startsWith('exclude:')).map((term) => term.slice(8)),
    )
    const included = terms.filter((term) => !term.startsWith('exclude:'))
    const wanted = requestedFormats(included)
    return rankResources(rows, included, type).filter((row) =>
      row.formats
        .trim()
        .split(/\s+/)
        .some((format) => !rejected.has(format) && (!wanted.size || wanted.has(format))),
    )
  }
  // "Original pack" is a download choice in the library, not a keyword
  // in the title of any one document. Exclude AI skill bundles unless named.
  const original = terms.includes('original') || terms.includes('originals')
  const fullPhrase = terms.length >= 3 ? ' ' + terms.join(' ') + ' ' : ''
  const qualifiedTitle =
    original &&
    terms.length >= 3 &&
    rows.some(
      (row) => headingKey(row).includes(' ') && fullPhrase.includes(' ' + headingKey(row) + ' '),
    )
  const pack = terms.some((term) => /^(?:packs?|archives?|bundles?)$/.test(term))
  if (
    !qualifiedTitle &&
    ((original && (pack || terms.includes('zip'))) || (pack && terms.includes('resource'))) &&
    !terms.some((term) => /^(?:skill|skills|sample|example)$/.test(term))
  ) {
    const topic = terms.filter(
      (term) =>
        !/^(?:original|resources?|packs?|archives?|bundles?|files?|zip|version|source|please)$/.test(
          term,
        ),
    )
    const sources = rows.filter(originalPack)
    const formats = requestedFormats(topic)
    const matches = topic.length
      ? rankResources(sources, topic, type)
      : findResources(sources, [], type)
    return formats.size ? matches.filter((row) => formats.has(bundledTemplates[row.slug])) : matches
  }
  const requested = requestedFormats(terms)
  if (!qualifiedTitle && original && !terms.some((t) => /^(?:example|sample)$/.test(t))) {
    const subject = terms.filter(
      (term, i) =>
        !fileType(term, terms[i + 1]) &&
        !/^(?:originals?|please|source|versions?|copies|copy|files?|documents?|microsoft|formats?|as)$/.test(
          term,
        ),
    )
    if (!subject.length || requested.size) {
      // Rank by subject, then check the actual primary file. In particular a
      // skill delivered as a ZIP cannot supply an original Word document.
      const candidates = subject.length
        ? rankResources(rows, subject, type)
        : findResources(rows, [], type)
      return candidates.filter((row) => {
        if (!requested.size) return true
        if (row.formats.includes(' zip '))
          return requested.has('zip') || requested.has(bundledTemplates[row.slug])
        return [...requested].some((fmt) => row.formats.includes(' ' + fmt + ' '))
      })
    }
  }
  // An example PDF and an editable template are different deliverables.
  // Ignore words that are part of a title (for example an editable diagram skill).
  const wantsTemplate = (parts: string[]) =>
    parts.some((term) => /^(editable|fillable|unfilled)$/.test(term)) ||
    (parts.some((term) => /^(blank|empty)$/.test(term)) &&
      parts.some((term) =>
        /^(template|version|workbook|form|copy|document|file|worksheet|spreadsheet)$/.test(term),
      ))
  const asksForBlank = (parts: string[]) =>
    wantsTemplate(parts) || parts.some((term) => /^(blank|template)$/.test(term))
  let editable = wantsTemplate(terms)
  const edition =
    asksForBlank(terms) || terms.some((term) => /^(example|sample|original)$/.test(term))
  if (!requested.size && !edition) return findResources(rows, terms, type)
  let sourceOnly =
    (original || asksForBlank(terms)) && !terms.some((t) => /^(?:example|sample)$/.test(t))
  const available = (row: T) => {
    if (sourceOnly && originalPack(row) && requested.size && !requested.has('zip')) {
      return requested.has(bundledTemplates[row.slug])
    }
    if (editable) {
      const diagram =
        terms.some((t) => t === 'diagram' || t === 'draw') && row.formats.includes(' drawio ')
      if (!diagram && (row.type !== 'template' || !/ (?:docx|xlsx|pptx|drawio) /.test(row.formats)))
        return false
    }
    if (!requested.size) return true
    for (const format of requested) if (row.formats.includes(' ' + format + ' ')) return true
    return false
  }
  // A named title stays the subject even if its requested edition does not
  // exist. Do not substitute an unrelated document with the same extension.
  if (terms.length >= 3) {
    const phrase = fullPhrase
    const named = rows.filter((row) => {
      const label = headingKey(row)
      return label.includes(' ') && phrase.includes(' ' + label + ' ')
    })
    if (named.length) {
      const longest = Math.max(...named.map((row) => headingKey(row).length))
      const exact = named.filter(
        (row) => headingKey(row).length === longest && matchesResourceType(row.type, type),
      )
      // A title can name an input type (e.g. a review of PDF exports).
      // Only qualifiers outside the title specify the requested edition.
      requested.clear()
      const label = headingKey(named.find((row) => headingKey(row).length === longest)!)
      const rest = phrase
        .replace(' ' + label + ' ', ' ')
        .trim()
        .split(' ')
      rest.forEach((term, i) => {
        const format = fileType(term, rest[i + 1])
        if (format) requested.add(format)
      })
      editable = wantsTemplate(rest)
      sourceOnly =
        (rest.includes('original') || asksForBlank(rest)) &&
        !rest.some((t) => /^(?:example|sample)$/.test(t))
      if (asksForBlank(rest) && !editable)
        return exact.filter((row) => row.type === 'template' && available(row))
      return requested.size || editable ? exact.filter(available) : exact
    }
  }
  // Resolve a shortened title *before* looking at its file type. Otherwise
  // the desired format can outweigh the subject and promote unrelated files.
  const titleWords = terms.filter(
    (term, i) =>
      !fileType(term, terms[i + 1]) &&
      !/^(?:as|please|you|us|your|provide|would|may|any|want|send|could|give|need|have|where|there|file|format|version|copy|microsoft|available|editable|blank|unfilled|worked|sample|example|original|document|link|looking|save|export)$/.test(
        term,
      ),
  )
  if (titleWords.length >= 2) {
    const phrase = ' ' + titleWords.join(' ') + ' '
    const titled = rows.filter((row) => (' ' + headingKey(row) + ' ').includes(phrase))
    if (titled.length === 1) {
      const row = titled[0]
      if (!matchesResourceType(row.type, type) || !available(row)) return []
    }
  }
  // Readers often shorten a document name before specifying its format.
  // If a distinctive part of the title identifies one document, a common
  // term like "editable" must not bring back unrelated Word downloads.
  const subject = terms.filter(
    (term, i) =>
      !fileType(term, terms[i + 1]) &&
      !/^(?:blank|editable|example|template|original|guide|file|version|copy|document|microsoft)$/.test(
        term,
      ),
  )
  if (subject.some((term) => term.length >= 4)) {
    const labels = rows.map(headingKey)
    for (let i = 0; i < subject.length; i++) {
      const term = subject[i]
      if (term.length < 4) continue
      const matches = labels.filter((title) => (' ' + title + ' ').includes(' ' + term + ' '))
      if (matches.length !== 1) continue
      const words = matches[0].split(' ')
      if (words[0] !== term) continue
      const identified = rows.find((row) => headingKey(row) === matches[0])!
      const named = /[a-z][A-Z]/.test(identified.title.split(' ')[0])
      if (!named && (!subject[i + 1] || subject[i + 1] !== words[1])) continue
      if (!matchesResourceType(identified.type, type) || !available(identified)) return []
    }
  }
  // A shortened name followed by "template" still refers to that
  // particular document. A published example cannot become a blank form.
  if (asksForBlank(terms) && !editable) {
    const subjectWords = terms.filter(
      (term, i) =>
        !fileType(term, terms[i + 1]) &&
        !/^(template|blank|file|version|copy|document|example|sample|form|for|please|as|your)$/.test(
          term,
        ),
    )
    if (subjectWords.length) {
      const first = subjectWords[0]
      const candidates = rows.filter((row) => headingKey(row).split(' ')[0] === first)
      if (candidates.length === 1) {
        const named = candidates[0]
        const words = headingKey(named).split(' ')
        if (
          (/[a-z][A-Z]/.test(named.title.split(' ')[0]) ||
            (subjectWords.length >= 2 && subjectWords.every((term, i) => term === words[i]))) &&
          named.type !== 'template' &&
          !words.includes('template')
        )
          return []
      }
    }
  }
  return findResources(rows, terms, type).filter(available)
}

function findResources<T extends SearchEntry>(rows: T[], terms: string[], type: string) {
  const scoped = type ? rows.filter((row) => matchesResourceType(row.type, type)) : rows
  if (!terms.length) return scoped
  const matches = literalMatcher(terms)
  const strict = scoped.filter((row) => matches(row.haystack))
  const query = roots(terms.join(' '))
  // Preserve literal code and prefix lookup, especially when someone is still typing.
  if (query.length < 2 || (strict.length && query.length < 3)) {
    const scores = new Map(strict.map((r) => [r.slug, scoreFor(r, terms, r.type)]))
    return strict.sort((a, b) => scores.get(b.slug)! - scores.get(a.slug)!)
  }
  const index = vocabularyFor(rows)
  for (let i = 0; i < rows.length; i++) {
    if (!type || matchesResourceType(rows[i].type, type)) indexRow(rows[i], i, index)
  }
  const required = query.map((word) => word.length < 3 || /\d/.test(word))
  const idf: number[] = []
  const columns = query.map((term) => {
    const direct = index.columns.get(term)
    const alternatives = relatedWords.get(term)
    const weights = new Float64Array(rows.length)
    let frequency = 0
    if (alternatives)
      for (const alias of alternatives) {
        const related = index.columns.get(alias)
        if (!related) continue
        for (let i = 0; i < related.length; i += 2) {
          const position = related[i]
          weights[position] = Math.max(weights[position], related[i + 1] * aliasDiscount)
        }
      }
    // A literal mention backed by a title synonym is stronger than the
    // same mention in isolation. Keep it below a literal topic or title.
    if (direct)
      for (let i = 0; i < direct.length; i += 2) {
        const position = direct[i]
        const weight = direct[i + 1]
        if (!type || matchesResourceType(rows[position].type, type)) frequency++
        const alias = weights[position]
        weights[position] = Math.max(
          weight,
          alias === titleWeight * aliasDiscount ? titleWeight * 0.8 : alias,
        )
      }
    idf.push(Math.log(1 + scoped.length / Math.max(2, frequency)))
    return weights
  })
  const literal = new Set(strict)
  const minimum = Math.max(2, Math.ceil(query.length * 0.4))
  const ranked: { row: T; score: number }[] = []
  for (let position = 0; position < rows.length; position++) {
    const row = rows[position]
    if (type && !matchesResourceType(row.type, type)) continue
    const direct = literal.has(row)
    let hits = 0
    let specific = 0
    let indexed = false
    let sum = 0
    let missing = false
    for (let i = 0; i < columns.length; i++) {
      const weight = columns[i][position]
      if (!weight && required[i]) missing = true
      if (weight > 0) hits++
      if (weight >= 2.7) specific++
      if (weight >= 1.35) indexed = true
      sum += weight * idf[i]
    }
    // Generic mentions in body text alone are not evidence for a sparse match.
    if (!direct && (hits < minimum || !indexed || (!specific && hits * 2 <= query.length))) continue
    if (!direct && missing) continue
    // A catalogue title with strong subject coverage can answer a query even
    // when the literal words also occur deep in an unrelated article.
    if (!direct && strict.length && (specific < 2 || hits < query.length - 1)) continue
    const score = sum * (hits / query.length) ** 0.8
    const priority = direct ? score + scoreFor(row, terms, row.type) * 0.25 + 0.25 : score
    ranked.push({ row, score: priority })
  }
  if (!ranked.length) return []
  ranked.sort(
    (a, b) => b.score - a.score || scoreFor(b.row, terms, '') - scoreFor(a.row, terms, ''),
  )
  const threshold = ranked[0].score * (strict.length ? 0.62 : 0.55)
  const results = ranked
    .filter(({ row, score }) => literal.has(row) || score >= threshold)
    .map(({ row }) => row)
  // A pasted catalogue URL slug or heading is unambiguous. Keep other matches.
  if (strict.length && results.length > 1) {
    const phrase = terms.join(' ')
    const exact = strict.find(
      (row) => normalizedKey(row, slugs, row.slug) === phrase || headingKey(row) === phrase,
    )
    if (exact && results[0] !== exact) return [exact, ...results.filter((row) => row !== exact)]
  }
  return results
}
