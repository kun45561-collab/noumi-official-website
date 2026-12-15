import { OFFICIAL_PRODUCT_AUTH_TARGET_PATH, OFFICIAL_PRODUCT_AUTH_URL } from './official-site'
import chatgpt from '@/app/(frontend)/compare/chatgpt.json'
import seeds from './compare-seed.json'
import proofCopy from './compare-proof-copy.json'

export type ComparePageContent = {
  slug: string
  competitor: string
  lead: string
  sectionTitle: string
  sectionDescription: string
  rows: Array<{ dimension: string; noumi: string; competitor: string }>
  faqs: Array<{ question: string; answer: string }>
  title?: string | null
  description?: string | null
  logo?: string | null
  publishedAt?: string | null
  updatedAt?: string | null
}

export const comparePageSeeds: ComparePageContent[] = seeds

export function getCompareSeed(slug: string): ComparePageContent | undefined {
  return comparePageSeeds.find((page) => page.slug === slug)
}

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }
    return entities[character]
  })

/** Copy fields accept emphasis, never HTML, links, scripts or arbitrary attributes. */
function inlineCopy(value: string) {
  return escapeHtml(value)
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
}

const plainCopy = (value: string) => value.replace(/\*\*|`/g, '')

const illustration = chatgpt.html.slice(
  chatgpt.html.indexOf('<figure class="nh-hero'),
  chatgpt.html.indexOf('<section id="comparison"'),
)

// Shared examples describe Noumi's demonstrated capabilities, independently of the rival.
const sharedProductHtml = chatgpt.html.slice(
  chatgpt.html.indexOf('<section class="bv-accuracy'),
  chatgpt.html.indexOf('<section class="ed-reading ed-questions"'),
)

type ProofSection = 'accuracy' | 'evidence' | 'parsing' | 'outputs' | 'change'
type ProofImage = 'contract' | 'architecture' | 'proposal' | 'matrix' | 'response'
type CompetitorProofCopy = Record<ProofSection, { title: string; context: string }> & {
  alt: Record<ProofImage, string>
}

const competitorProofCopy: Record<string, CompetitorProofCopy> = proofCopy

const proofHeadings: Record<ProofSection, string> = {
  accuracy: 'bv-accuracy-title',
  evidence: 'pf-evidence-title',
  parsing: 'pf-lab-title',
  outputs: 'pf-output-title',
  change: 'vp-change-title',
}

const proofImageAlts: Record<ProofImage, string[]> = {
  contract: [
    'Contract Deviations worksheet from the downloadable Excel workbook, showing the customer clause, both positions and the proposed next step.',
    'The contract deviations worksheet comparing buyer clauses, supplier positions and proposed handling.',
  ],
  architecture: ['Full page of the system architecture'],
  proposal: [
    'Page 24 of the bid response, specifying Word, Excel and PowerPoint acceptance checks.',
  ],
  matrix: [
    'The requirements worksheet showing buyer clauses, the proposed capability, assessments and supporting evidence.',
  ],
  response: [
    'Section 6.10 of the proposal draft makes the revised eight-hour recovery time and 24-hour recovery point objectives conditional on verifying Addendum 01.',
  ],
}

/** Contextualize reviewed proof while keeping the actual evidence, downloads and interactions intact. */
function renderSharedProductHtml(slug: string): string {
  const copy = competitorProofCopy[slug]
  if (!copy) return sharedProductHtml

  let html = sharedProductHtml
  for (const key of Object.keys(proofHeadings) as ProofSection[]) {
    const id = proofHeadings[key]
    const { title, context } = copy[key]
    const heading = new RegExp(`<h2 id="${id}">[^<]*</h2>(\\s*)(<p>)?`)
    html = html.replace(heading, (_match, spacing: string, paragraph?: string) => {
      const renderedHeading = `<h2 id="${id}">${escapeHtml(title)}</h2>`
      const renderedContext = escapeHtml(context)
      return paragraph
        ? `${renderedHeading}${spacing}<p>${renderedContext} `
        : `${renderedHeading}${spacing}<p class="ed-proof-context">${renderedContext}</p>${spacing}`
    })
  }

  for (const key of Object.keys(proofImageAlts) as ProofImage[]) {
    for (const original of proofImageAlts[key]) {
      html = html.replace(`alt="${original}"`, `alt="${escapeHtml(copy.alt[key])}"`)
    }
  }
  return html
}

const faqLink = /\[([^\]\n]+)\]\((#[\w-]+|\/(?![\/\\])[^\s()<>"'\\]*|https:\/\/[^\s()<>"'\\]+)\)/g

function renderFaqAnswer(answer: string) {
  let html = ''
  let offset = 0
  for (const match of answer.matchAll(faqLink)) {
    const [markup, label, url] = match
    html += escapeHtml(answer.slice(offset, match.index))
    html += `<a href="${escapeHtml(url)}">${escapeHtml(label)}</a>`
    offset = match.index + markup.length
  }
  return html + escapeHtml(answer.slice(offset))
}

function renderQuestions(questions: ComparePageContent['faqs'], competitor: string) {
  if (!questions.length) return ''
  return `<section class="ed-reading ed-questions" aria-labelledby="ed-qa"><h2 id="ed-qa">Frequently asked questions about Noumi vs ${competitor}</h2><div>${questions
    .map(
      ({ question, answer }, index) =>
        `<details${index === 0 ? ' open' : ''}><summary><h3>${escapeHtml(question)}</h3></summary><p>${renderFaqAnswer(answer)}</p></details>`,
    )
    .join('')}</div></section>`
}

type ComparisonLink = Pick<ComparePageContent, 'slug' | 'competitor' | 'logo'>

const comparisonGroups = [
  ['chatgpt', 'claude', 'gemini', 'microsoft-365-copilot'],
  ['loopio', 'responsive', 'qorusdocs', 'inventive-ai'],
  ['vivun', 'gong', 'sifthub'],
  ['notebooklm', 'youmind', 'remio'],
  ['notion', 'gamma', 'beautiful-ai'],
].map((group) => group.map((name) => `noumi-vs-${name}`))

function comparisonLogo(logo: string | null | undefined) {
  return logo && /^\/compare-pages\/assets\/brands\/[a-z0-9-]+\.(?:svg|png|webp|ico)$/.test(logo)
    ? `<img src="${escapeHtml(logo)}" alt="">`
    : ''
}

function renderRelatedComparisons(slug: string, published: readonly ComparisonLink[]) {
  const group = comparisonGroups.find((item) => item.includes(slug))
  const sorted = [...published].sort((left, right) => left.slug.localeCompare(right.slug))
  const priority = group ? sorted.filter((page) => group.includes(page.slug)) : []
  const currentIndex = sorted.findIndex((page) => page.slug === slug)
  const remaining = [...sorted.slice(currentIndex + 1), ...sorted.slice(0, currentIndex + 1)]
  const related = [...new Set([...priority, ...remaining])]
    .filter((page) => page.slug !== slug)
    .slice(0, 6)
  if (!related.length) return ''

  const cards = related.map((page) => {
    const name = escapeHtml(page.competitor)
    const logo = comparisonLogo(page.logo)
    return `<li><a href="/compare/${encodeURIComponent(page.slug)}" class="ed-related-card"><span class="ed-related-icon" aria-hidden="true">${logo || name.slice(0, 1)}</span><span>Noumi <span class="ed-related-vs">vs</span> ${name}</span><span class="ed-related-arrow" aria-hidden="true">→</span></a></li>`
  }).join('')
  return `<section class="ed-related ed-wrap" aria-labelledby="ed-related-title"><h2 id="ed-related-title">Keep comparing with Noumi</h2><ul>${cards}</ul><a class="ed-related-all" href="/compare">View all comparisons <span aria-hidden="true">→</span></a></section>`
}

/** Render structured CMS copy in the established comparison template. */
export function renderComparePage(
  content: ComparePageContent,
  published: readonly ComparisonLink[] = [],
) {
  const isChatGPT = content.slug === 'noumi-vs-chatgpt'
  const name = escapeHtml(content.competitor)
  const path = `/compare/${encodeURIComponent(content.slug)}`
  const title = content.title || `Noumi vs ${content.competitor} for solution consultants | Noumi`
  const description =
    (isChatGPT && content.description === 'Compare Noumi’s specialist workspace for solution consultants with ChatGPT, from requirements analysis to complete, editable proposals, matrices and presentations.'
      ? 'Compare Noumi and ChatGPT for presales work, from extracting requirements and checking source documents to drafting proposals, matrices and presentations.'
      : content.description) ||
    (content.slug === 'noumi-vs-gong'
      ? 'Compare Gong and Noumi for sales calls and presales work, from reviewing meeting transcripts to creating proposals and technical deliverables.'
      : `Compare Noumi with ${content.competitor} for requirements review, source evidence, project knowledge and editable presales deliverables.`)
  const questions = content.faqs.filter((item) => item.question?.trim() && item.answer?.trim())
  const logo = comparisonLogo(content.logo)
  const heading = isChatGPT
    ? `Noumi <i>vs</i><br> ${name}`
    : `Noumi <i>vs</i> <span class="ed-rival-name">${name}</span>`
  const breadcrumb = `<nav class="ed-breadcrumb ed-wrap" aria-label="Breadcrumb"><ol><li><a href="/">Home</a></li><li><a href="/compare">All comparisons</a></li><li aria-current="page">Noumi vs ${name}</li></ol></nav>`
  const hero = `<section class="ed-detail-intro ed-wrap${isChatGPT ? '' : ' ed-detail-intro--named'}"><div class="ed-hero-copy"><h1>${heading}</h1><p>${inlineCopy(content.lead)}</p><div class="ed-hero-actions"><a class="ed-primary" href="#comparison">See the comparison</a><a class="noumi-modern-cta" href="${escapeHtml(OFFICIAL_PRODUCT_AUTH_URL)}" data-analytics-cta-id="compare_hero_try_free" data-analytics-event="official_cta_clicked" data-analytics-placement="hero" data-analytics-source-path="${path}" data-analytics-target-path="${OFFICIAL_PRODUCT_AUTH_TARGET_PATH}">Try Noumi Free</a></div></div>${illustration}`
  const table = `<section id="comparison" class="ed-comparison ed-wrap"><div class="ed-comparison-heading"><h2>Noumi vs ${name}: ${inlineCopy(content.sectionTitle)}</h2><p>${inlineCopy(content.sectionDescription)}</p></div><div class="ed-table-scroll" role="region" aria-label="Noumi and ${name} feature comparison. Scroll horizontally on smaller screens." tabindex="0"><table class="ed-compare-table"><caption class="ed-sr">Noumi vs ${name} for presales and solution consultants</caption><colgroup><col class="ed-col-label"><col class="ed-col-noumi"><col class="ed-col-chatgpt"></colgroup><thead><tr><th scope="col"><span class="ed-sr">Capability</span></th><th scope="col"><div><img src="/compare-pages/assets/logo.svg" alt="">Noumi</div></th><th scope="col"><div>${logo}${name}</div></th></tr></thead><tbody>${content.rows
    .map(
      (row) =>
        `<tr><th scope="row">${inlineCopy(row.dimension)}</th><td>${inlineCopy(row.noumi)}</td><td>${inlineCopy(row.competitor)}</td></tr>`,
    )
    .join('')}</tbody></table></div></section>`
  return {
    title,
    description,
    path,
    isDetail: true,
    styles: [...chatgpt.styles, 'v5-comparisons'],
    html:
      breadcrumb + hero + table + renderSharedProductHtml(content.slug) +
      renderQuestions(questions, name) + renderRelatedComparisons(content.slug, published),
    schema: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Article',
          '@id': `https://noumi.ai${path}`,
          url: `https://noumi.ai${path}`,
          name: plainCopy(title),
          headline: `Noumi vs ${content.competitor}`,
          author: { '@type': 'Organization', name: 'Noumi' },
          ...(content.publishedAt && { datePublished: content.publishedAt.slice(0,10) }),
          dateModified: content.updatedAt && content.updatedAt > '2026-12-15' ? content.updatedAt.slice(0,10) : '2026-12-15',
          image: 'https://noumi.ai/compare-pages/assets/v3-deliverables/workspace-client.webp',
          description,
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Noumi', item: 'https://noumi.ai' },
            { '@type': 'ListItem', position: 2, name: 'All comparisons', item: 'https://noumi.ai/compare' },
            {
              '@type': 'ListItem',
              position: 3,
              name: `Noumi vs ${content.competitor}`,
              item: `https://noumi.ai${path}`,
            },
          ],
        },
        ...(questions.length
          ? [
              {
                '@type': 'FAQPage',
                mainEntity: questions.map(({ question, answer }) => ({
                  '@type': 'Question',
                  name: question,
                  acceptedAnswer: { '@type': 'Answer', text: answer.replace(faqLink, '$1') },
                })),
              },
            ]
          : []),
      ] as const,
    },
  }
}
