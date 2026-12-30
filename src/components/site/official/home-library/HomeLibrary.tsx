import { assetFor, pathFor, root } from '@/lib/site/free-library-paths'
import { TemplateStrip } from './TemplateStrip'
import { ReviewRail } from './ReviewRail'
import styles from './HomeLibrary.module.css'

type Palette = 'iris' | 'grove' | 'linen'

// These links are for reviewing the two new sections on the test site only.
export async function previewPalette(
  params: Promise<{ palette?: string | string[] }>,
): Promise<Palette> {
  const preview = ['local', 'staging'].includes(process.env.NEXT_PUBLIC_APP_ENV || '')
  if (!preview) return 'linen'
  const { palette } = await params
  return palette === 'grove' || palette === 'iris' ? palette : 'linen'
}

// These catalogue covers are cropped differently from the full first page.
const croppedCovers = new Set([
  'vendor-security-pdf-form-extraction-skill',
  'software-implementation-statement-of-work',
  'interactive-html-prototype-for-design-review',
])

// Use the library's static previews without loading the full catalogue on the homepage.
function preview(slug: string, column: number) {
  // The kickoff deck shows the two-week action register on slide 10.
  if (slug === 'software-implementation-kickoff-roadmap-deck') {
    const src = '/assets/home/headlands/kickoff-roadmap.webp'
    return {
      src,
      srcSet: `/assets/home/preview-sizes/kickoff-800.webp 800w, ${src} 1440w`,
      sizes: '(max-width: 760px) clamp(210px, 63vw, 330px), clamp(280px, 24.8vw, 506px)',
    }
  }

  const dir = assetFor(slug + '/')
  if (column % 2) {
    const small = croppedCovers.has(slug) ? 'page-1-480.webp' : 'cover-480.webp'
    const medium =
      slug === 'buyer-review-agenda-for-a-software-proposal' ? `${dir}page-1-576.webp 576w, ` : ''
    return {
      src: dir + 'page-1.webp',
      srcSet: `${dir}${small} 480w, ${medium}${dir}page-1-720.webp 720w`,
      sizes:
        column === 1 || column === 5
          ? '(max-width: 760px) clamp(192px, 55vw, 255px), clamp(212px, 19vw, 350px)'
          : '(max-width: 760px) clamp(150px, 41vw, 199px), clamp(175px, 15vw, 298px)',
    }
  }
  const budget = slug === 'capex-and-opex-cloud-budget-transition-model'
  return {
    className: budget ? styles.budgetSheet : undefined,
    src: dir + 'cover.webp',
    srcSet: `${dir}cover-480.webp 480w, ${dir}cover-800.webp 800w, ${dir}cover.webp 1200w`,
    sizes: budget
      ? '(max-width: 760px) clamp(296px, 89vw, 465px), clamp(412px, 37vw, 734px)'
      : '(max-width: 760px) clamp(210px, 63vw, 330px), clamp(292px, 26vw, 520px)',
  }
}

const columns = [
  [
    ['rfp-compliance-matrix-template', 'RFP compliance matrix', 'XLSX'],
    ['interface-design-research-for-a-demo-prototype', 'Analytics dashboard', 'HTML'],
    ['capex-and-opex-cloud-budget-transition-model', 'Cloud budget and cash flow', 'XLSX'],
  ],
  [
    ['buyer-review-agenda-for-a-software-proposal', 'Buyer agenda', 'DOCX'],
    ['vendor-security-pdf-form-extraction-skill', 'Security review', 'PDF'],
  ],
  [
    ['hybrid-cloud-integration-and-api-data-flow-diagrams', 'API data flow', 'Draw.io'],
    ['software-implementation-kickoff-roadmap-deck', 'Project kickoff action register', 'PPTX'],
    ['enterprise-it-and-cloud-rfp-response-template', 'RFP response', 'DOCX'],
  ],
  [
    ['software-implementation-statement-of-work', 'Statement of work', 'DOCX'],
    ['interactive-html-prototype-for-design-review', 'Design prototype', 'HTML'],
    ['software-upgrade-business-case-and-funding-request', 'Funding request', 'PDF'],
  ],
  [
    ['kubernetes-architecture-icons-and-visio-stencil', 'Kubernetes architecture'],
    ['aws-architecture-diagrams-in-draw-io', 'AWS architecture', 'Draw.io'],
    ['interactive-executive-dashboard-skill', 'Executive dashboard', 'HTML'],
  ],
  [
    ['gitlab-decision-to-index-code-on-demand', 'Data indexing', 'PDF'],
    ['usds-project-delivery-and-handoff-record', 'Project handoff', 'PDF'],
  ],
  [
    ['interactive-architecture-diagramming-with-archify', 'Architecture diagram', 'PNG'],
    ['interactive-architecture-playground-skill', 'Architecture demo', 'HTML'],
    ['slidev-technical-demo-presentation-skill', 'Technical demo slides', 'Slidev'],
  ],
  [
    ['how-to-rewrite-a-software-proposal-summary-for-an-executive', 'Executive summary', 'PDF'],
    ['software-implementation-scope-attachment', 'Project scope', 'DOCX'],
    ['gitlab-audit-event-streaming-migration-proposal', 'Migration proposal', 'PDF'],
  ],
] as const

function Arrow({ external = false }: { external?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={external ? 'M5 19 19 5M6 5h13v13' : 'M3 12h17m-7-7 7 7-7 7'} />
    </svg>
  )
}

export function TemplateWall({ palette }: { palette: Palette }) {
  return (
    <section
      className={styles.library}
      id="templates"
      data-palette={palette}
      aria-labelledby="templates-title"
    >
      <div className={styles.invitation}>
        <h2 id="templates-title">
          Start with a template.
          <br /> See a finished example.
        </h2>
        <a href={root}>
          Explore the Free Library <Arrow />
        </a>
      </div>
      <TemplateStrip>
        {columns.map((column, index) => (
          <div key={column[0][0]} className={styles.stack}>
            {column.map(([slug, name, format]) => (
              <a
                draggable={false}
                key={slug}
                href={pathFor(slug)}
                className={styles.sample}
                data-title={name}
                aria-label={format ? name + ' (' + format + ')' : name}
              >
                {/* The sheet crop is controlled by CSS, including its printable margins. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  {...preview(slug, index)}
                  loading="lazy"
                  draggable={false}
                  decoding="async"
                  alt=""
                />
              </a>
            ))}
          </div>
        ))}
      </TemplateStrip>
    </section>
  )
}

const g2 = 'https://www.g2.com/products/noumi-ai/reviews'

// Named headlines are excerpts from the linked G2 reviews. The anonymous
// headlines and all supporting text are summaries. Checked 2026-12-28.
const reviews = [
  {
    id: '14325100',
    rating: 5,
    role: 'Product manager',
    author: 'Yijing Z.',
    title: '“Noumi can take me straight to the specific detail I need”',
    text: 'Yijing found a past project’s rule for matching records when two people share a phone number.',
  },
  {
    id: '14305123',
    rating: 5,
    role: 'Solution consultant',
    title: 'Architecture diagrams from meeting notes',
    text: 'A consultant turned requirements into process flows and refined them for client meetings.',
  },
  {
    id: '14368676',
    rating: 4.5,
    role: 'Key account manager',
    title: 'A 15-page spec became a three-page brief',
    text: 'Noumi also drafted a one-page compliance sheet. The account manager still checked the dates.',
  },
  {
    id: '14340724',
    rating: 3.5,
    role: 'Project manager',
    author: 'Su X.',
    title: '“Everything for a project stays in one workspace”',
    text: 'Su drafts in Noumi while the team comments in Feishu. Longer tasks can require reconnecting Feishu.',
  },
]

function Stars({ rating }: { rating: number }) {
  return (
    <span className={styles.stars} role="img" aria-label={rating + ' out of 5 stars'}>
      {[0, 1, 2, 3, 4].map((n) => (
        <span key={n}>
          <span style={{ width: Math.max(0, Math.min(1, rating - n)) * 100 + '%' }} />
        </span>
      ))}
    </span>
  )
}

function Reviewer({ author }: { author?: string }) {
  return (
    <span className={styles.avatar} aria-hidden="true">
      {author ? (
        author[0]
      ) : (
        <svg
          viewBox="0 0 24 24"
          width="23"
          height="23"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
        >
          <circle cx="12" cy="8" r="3.6" />
          <path d="M5 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5" />
        </svg>
      )}
    </span>
  )
}

export function CustomerReviews({ palette }: { palette: Palette }) {
  return (
    <section
      className={styles.reviews}
      data-palette={palette}
      id="reviews"
      aria-labelledby="reviews-title"
    >
      <ReviewRail
        heading={<h2 id="reviews-title">What customers say about Noumi</h2>}
        summary={
          <a className={styles.score} href={g2} target="_blank" rel="noopener noreferrer">
            <Stars rating={4.5} />
            <strong>4.5 on G2</strong>
            <Arrow external />
          </a>
        }
        reviews={reviews.map(({ id, title, text, author, role, rating }) => ({
          id,
          href: g2 + '/noumi-ai-review-' + id,
          content: (
            <>
              <div className={styles.reviewTop}>
                <Stars rating={rating} />
              </div>
              <h3>{title}</h3>
              <p>{text}</p>
              <div className={styles.byline}>
                <Reviewer author={author} />
                <span>
                  <strong>{author || 'Verified user'}</strong>
                  {role}
                </span>
                <span className={styles.read}>
                  <span>Read on G2</span>
                  <Arrow external />
                </span>
              </div>
            </>
          ),
        }))}
      />
    </section>
  )
}
