import Link from 'next/link'
import { LibraryConnection } from '../LibraryConnection'
import { IconArrow } from '../free-library/icons'
import { SITE_ENTITIES } from '@/lib/site/json-ld'
import type { Metadata } from 'next'
import type { UseCaseLibraryEntry } from '@/payload-types'
import { draftMode } from 'next/headers'
import { notFound } from 'next/navigation'
import { StructuredData } from '@/components/site/StructuredData'
import {
  createOfficialMetadata,
  OFFICIAL_PRODUCT_AUTH_URL,
  OFFICIAL_SITE_URL,
} from '@/lib/site/official-site'
import { renderMarkdownToHtml } from '@/lib/site/markdown'
import { restoreCaseDeliverableLinks } from '@/lib/site/usecase-deliverables'
import { reviewFileLabels } from '@/lib/site/usecase-review-labels'
import {
  findUseCaseExample,
  getCategoryExamples,
  getPrimaryUseCaseCategory,
  getUseCaseLibrary,
} from '@/lib/site/usecase-library-cms'
import {
  libraryCover,
  libraryShare,
  USECASE_CATALOG,
  type LibraryExample,
} from '@/lib/site/usecase-library-examples'
import {
  libraryPath,
  PRESALES_PLAYBOOK_PATH,
  USECASE_FILTERS,
  USECASE_LIBRARY_PATH,
} from '@/lib/site/usecase-library-routes'
import { CASE_GUIDE_TITLE_SUFFIX, CaseTryLink } from './CaseDemoHeader'
import { caseExample } from './rfpExamples'
import { CaseWorkspace } from './workspace/CaseWorkspace'
import { caseWorkspaceData } from './workspace/workspace-data'
import { cardOutputs } from './card-outputs'
import { coverCandidates, normalizeApostrophes } from './LibraryCardGrid'
import { CountedLibraryCards, RecordLibraryView } from './LibraryViews'
import { LibrarySearch, type SearchCard } from './LibrarySearch'
import '../library-chrome.css'
import styles from './library.module.css'

const detailPath = libraryPath
const socialImage = libraryShare
const absoluteUrl = (path: string) => new URL(path, OFFICIAL_SITE_URL).href

export async function libraryMetadata(pathSlug: string, search = ''): Promise<Metadata> {
  const slug = findUseCaseExample(pathSlug)?.slug || pathSlug
  const entries = await getUseCaseLibrary(slug)
  const entry = entries.find((page) => page.slug === slug)
  if (!entry) return { robots: { index: false, follow: false } }
  const list = USECASE_FILTERS.find((filter) => filter.slug === slug)
  const examples = list ? getCategoryExamples(entries, list.slug) : []
  const leadExample = list ? examples[0] : entry
  const image =
    slug === 'all'
      ? '/assets/usecase-library/library-overview-share.jpg'
      : leadExample && socialImage(leadExample.slug)
  // The page already displays the long guide label next to the H1.
  const topic = entry.title
    .split(CASE_GUIDE_TITLE_SUFFIX)[0]
    .replace(/\s*[—–|]\s*(?:Noumi(?:\.ai)?)?\s*$/i, '')
    .trim()
  const copy = caseExample(slug)
  const title = copy?.title ?? (list ? entry.title : topic + ' | Noumi')
  const base = createOfficialMetadata({
    title,
    description: copy?.description ?? entry.description,
    pathname: list?.href || detailPath(slug),
    image,
  })
  const selectedImage = image && {
    url: absoluteUrl(image),
    width: 1200,
    height: 630,
    alt: list
      ? `Noumi presales examples for ${list.label === 'All' ? 'the sales cycle' : list.label}`
      : entry.coverAlt || entry.heading,
  }
  return {
    ...base,
    ...(list && (!examples.length || search.trim()) && { robots: { index: false, follow: true } }),
    openGraph: {
      ...base.openGraph,
      title: copy?.title ?? entry.shareTitle,
      description: copy?.description ?? entry.shareDescription,
      images: selectedImage ? [selectedImage] : base.openGraph?.images,
    },
    twitter: {
      card: 'summary_large_image',
      title: copy?.title ?? entry.shareTitle,
      description: copy?.description ?? entry.shareDescription,
      images: selectedImage
        ? [{ url: selectedImage.url, alt: selectedImage.alt }]
        : base.twitter?.images,
    },
  }
}

type Crumb = { href: string; label: string }

function LibraryBreadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav className={styles.crumbs} aria-label="Breadcrumb">
      <ol>
        {items.map(({ href, label }, index) => (
          <li key={href}>
            {index === items.length - 1 ? (
              <span aria-current="page">{label}</span>
            ) : (
              <Link href={href}>{label}</Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}

function LibrarySchema({
  entry,
  path,
  items,
  list,
  pageName = entry.heading,
}: {
  entry: UseCaseLibraryEntry
  path: string
  items: Crumb[]
  list?: UseCaseLibraryEntry[]
  pageName?: string
}) {
  const canonical = absoluteUrl(path)
  const mainEntity = list ? { mainEntity: { '@id': `${canonical}#examples` } } : {}
  return (
    <StructuredData
      data={{
        '@context': 'https://schema.org',
        '@graph': [
          ...SITE_ENTITIES,
          {
            '@type': list ? 'CollectionPage' : 'WebPage',
            '@id': `${canonical}#webpage`,
            url: canonical,
            name: pageName,
            description: entry.description,
            inLanguage: 'en',
            isPartOf: { '@id': absoluteUrl('/#website') },
            publisher: { '@id': absoluteUrl('/#organization') },
            ...(!list && {
              primaryImageOfPage: {
                '@type': 'ImageObject',
                url: absoluteUrl(socialImage(entry.slug)),
              },
            }),
            breadcrumb: { '@id': `${canonical}#breadcrumb` },
            ...mainEntity,
          },
          {
            '@type': 'BreadcrumbList',
            '@id': `${canonical}#breadcrumb`,
            itemListElement: items.map(({ href, label }, index) => ({
              '@type': 'ListItem',
              position: index + 1,
              name: label,
              item: absoluteUrl(href),
            })),
          },
          ...(list
            ? [
                {
                  '@type': 'ItemList',
                  '@id': `${canonical}#examples`,
                  numberOfItems: list.length,
                  itemListElement: list.map(({ slug, cardTitle, heading }, index) => ({
                    '@type': 'ListItem',
                    position: index + 1,
                    name: caseLabel(slug, cardTitle || heading),
                    url: absoluteUrl(detailPath(slug)),
                  })),
                },
              ]
            : []),
        ],
      }}
    />
  )
}

// Keep the published URL and use the same label as the demo folder for this case.
function caseLabel(slug: string, fallback: string) {
  return slug === 'solution-proposal' ? (findUseCaseExample(slug)?.name ?? fallback) : fallback
}

function Editorial({ entry, detail = false }: { entry: UseCaseLibraryEntry; detail?: boolean }) {
  const original =
    (detail && caseExample(entry.slug)?.body) || normalizeApostrophes(entry.body ?? '')
  // Older CMS entries cite the original test filenames, which remain in the evidence.
  const body =
    entry.slug === 'security-questionnaire-response'
      ? original
          .replaceAll(
            'SurveyQA.xlsx',
            reviewFileLabels['AsterVale_Security_Questionnaire_v1.0.xlsx'],
          )
          .replaceAll(
            'SurveyReviewed.xlsx',
            reviewFileLabels['AsterVale_Security_Questionnaire_v1.1.xlsx'],
          )
      : original
  if (!body.trim()) return null
  // Published Markdown can still contain the former case names.
  const linkedBody = restoreCaseDeliverableLinks(body).replace(
    /\[(?:Controlled RFP response|(?:Controlled )?solution proposal)\](?=\(\/use-cases-library\/solution-proposal\))/gi,
    '[Technical Proposal]',
  )
  const evidence = detail ? findUseCaseExample(entry.slug)?.evidence : undefined
  const blocks = renderMarkdownToHtml(linkedBody)
    .split(detail ? /(?=<h[23][ >])/ : /(?=<h2[ >])/)
    .filter((block) => block.trim())
  const comparison = evidence
    ? blocks.findIndex((block) => block.includes('class="case-table"'))
    : -1
  return (
    <section
      className={evidence ? styles.editorial + ' ' + styles.reviewGuide : styles.editorial}
      aria-label="Guide"
    >
      {blocks.map((block, index) => {
        const heading = block.match(/^<h([23])(?=[ >])[\s\S]*?<\/h\1>/)?.[0]
        if (!heading)
          return (
            <div key={index} className={styles.lead} dangerouslySetInnerHTML={{ __html: block }} />
          )
        const headingText = heading.replace(/<a\b[^>]*>([\s\S]*?)<\/a>/g, '$1')
        const copy = (
          <div
            className={styles.articleCopy}
            dangerouslySetInnerHTML={{ __html: block.slice(heading.length) }}
          />
        )
        return (
          <div key={index} className={styles.articleRow}>
            <div
              className={styles.articleTitle}
              dangerouslySetInnerHTML={{ __html: headingText }}
            />
            {evidence && index === (comparison < 0 ? blocks.length - 1 : comparison) ? (
              <div>
                {copy}
                <details className={styles.reviewEvidence}>
                  <summary>{evidence.title}</summary>
                  <p>{evidence.description}</p>
                  {evidence.pages.map(({ src, width, height, caption }) => (
                    <figure key={src}>
                      <a href={src} target="_blank" rel="noreferrer">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={src} width={width} height={height} loading="lazy" alt={caption} />
                      </a>
                      <figcaption>{caption}</figcaption>
                    </figure>
                  ))}
                </details>
              </div>
            ) : (
              copy
            )}
          </div>
        )
      })}
    </section>
  )
}

function PlaybookEntry() {
  return (
    <aside className={styles.playbook} aria-label="Presales Playbook">
      <Link href={PRESALES_PLAYBOOK_PATH}>
        <div className={styles.playbookCopy}>
          <h2>
            Presales Playbook
            <IconArrow size={18} />
          </h2>
          <p>Follow one deal from its first RFP through the final buyer review.</p>
          <span className={styles.playbookAction}>
            Explore the playbook <IconArrow size={17} />
          </span>
        </div>
        <div className={styles.playbookArt} aria-hidden="true">
          {['rfp-compliance-matrix', 'customer-evaluation-deck'].map((slug) => {
            const cover = libraryCover(slug)
            const example = findUseCaseExample(slug)
            return (
              <img
                key={slug}
                src={cover}
                srcSet={coverCandidates(cover)}
                sizes="(max-width:719px) 102px, 148px"
                width="176"
                height="109"
                decoding="async"
                alt={example?.alt || 'Presales Playbook preview'}
              />
            )
          })}
        </div>
      </Link>
    </aside>
  )
}

function searchable(entry: UseCaseLibraryEntry): SearchCard {
  const ex = findUseCaseExample(entry.slug)!
  const outputs = cardOutputs(ex)
  const tags = (entry.editorialTags || ex.tags.join(','))
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean)
  return {
    slug: entry.slug,
    href: libraryPath(entry.slug),
    title: caseLabel(entry.slug, entry.cardTitle || ex.name),
    description: entry.summary || ex.summary,
    cover: libraryCover(entry.slug),
    alt:
      entry.slug === 'architecture-deployment-diagrams'
        ? 'On-premises deployment network topology diagram'
        : entry.coverAlt || ex.alt,
    tags,
    outputs,
    initialViews: ex.initialViews,
    terms: [
      ex.alias,
      entry.heading,
      ex.category,
      ...ex.inputs,
      ...ex.files.map((f) => f.label),
      ...outputs.map((output) => output.label),
    ].join(' '),
  }
}

const libraryTitle = 'Use Cases Library'
const categorySummaries: Record<string, string> = {
  rp: 'Requirement Analysis and spot gaps',
  'proposals-documents': 'Draft proposals and documents',
  diagrams: 'Diagram workflows and systems',
  presentations: 'Create sales presentations',
  'quotes-spreadsheets': 'Model ROI in spreadsheets',
  'research-business-cases': 'Research buyers and assess deals',
  'app-prototype': 'Build interactive app prototypes',
}

function Collection({
  entry,
  entries,
  filter,
}: {
  entry: UseCaseLibraryEntry
  entries: UseCaseLibraryEntry[]
  filter: (typeof USECASE_FILTERS)[number]
}) {
  const cases = getCategoryExamples(entries, filter.slug)
  const allCases = filter.slug === 'all' ? cases : getCategoryExamples(entries, 'all')
  const hero = entries.find(({ slug }) => slug === 'all') ?? entry
  const summary = filter.slug === 'all' ? '' : (categorySummaries[filter.slug] ?? filter.label)
  const pageName = summary ? libraryTitle + ': ' + summary : libraryTitle
  const crumbs = [
    { href: '/', label: 'Home' },
    { href: USECASE_LIBRARY_PATH, label: libraryTitle },
    ...(filter.slug === 'all' ? [] : [filter]),
  ]
  // Reuse the published memberships, including secondary categories and CMS overrides.
  const filters = USECASE_FILTERS.filter((f) => entries.some((row) => row.slug === f.slug)).map(
    (f) => ({
      ...f,
      members: f.slug === 'all' ? [] : getCategoryExamples(entries, f.slug).map((row) => row.slug),
    }),
  )
  return (
    <main className={styles.page} data-case-library="collection" data-category={filter.slug}>
      <LibrarySchema
        entry={entry}
        path={filter.href}
        items={crumbs}
        list={cases}
        pageName={pageName}
      />
      <div className={styles.shell + ' ' + styles.collectionShell}>
        <header className={styles.libraryHero}>
          <div className={styles.libraryIntro}>
            <h1>
              {libraryTitle}
              {summary && (
                <>
                  {': '}
                  <span className={styles.libraryTitleLine}>{summary}</span>
                </>
              )}
            </h1>
            <p>{hero.intro}</p>
          </div>
          <PlaybookEntry />
        </header>
        <LibrarySearch
          key={filter.slug}
          cards={allCases.map(searchable)}
          active={filter.slug}
          filters={filters}
        >
          <Editorial entry={entry} />
        </LibrarySearch>
      </div>
    </main>
  )
}

const casesWithWorkflowCta = new Set([
  'consulting-proposal-example',
  'security-questionnaire-response',
  'rfp-compliance-matrix',
  'go-no-go-decision',
  'account-research',
  'customer-evaluation-meeting-agenda',
  'solution-architecture-diagram',
  'roi-calculator',
  'implementation-timeline',
])

async function Detail({
  entry,
  example,
  entries,
}: {
  entry: UseCaseLibraryEntry
  example: LibraryExample
  entries: UseCaseLibraryEntry[]
}) {
  const shouldRecordView = entry._status === 'published' && !(await draftMode()).isEnabled
  const copy = caseExample(entry.slug)
  const demoIntro = {
    heading: copy?.heading ?? entry.heading,
    introduction: ['consulting-proposal-example', 'security-questionnaire-response'].includes(
      entry.slug,
    )
      ? normalizeApostrophes(copy?.intro ?? entry.intro)
      : (copy?.intro ?? entry.intro),
    standaloneHeading: Boolean(copy || example.source.project),
    continuousHeading: Boolean(example.evidence),
    tryHref: OFFICIAL_PRODUCT_AUTH_URL,
  }
  const category = USECASE_FILTERS.find((f) => f.slug === getPrimaryUseCaseCategory(entry))
  const crumbs = [
    { href: USECASE_LIBRARY_PATH, label: 'Use Cases Library' },
    ...(category ? [category] : []),
    {
      href: libraryPath(entry.slug),
      label: caseLabel(entry.slug, entry.cardTitle || example.name),
    },
  ]
  const related = example.related
    .flatMap((id) => {
      const record = USECASE_CATALOG.find((ex) => ex.id === id)
      const published = record && entries.find((row) => row.slug === record.slug)
      return published ? [published] : []
    })
    .slice(0, 3)
  return (
    <main
      className={styles.page}
      data-case-library="detail"
      data-case-slug={entry.slug}
      data-category={category?.slug}
    >
      {shouldRecordView && <RecordLibraryView key={entry.slug} slug={entry.slug} />}
      <LibrarySchema
        entry={copy ? { ...entry, description: copy.description } : entry}
        path={libraryPath(entry.slug)}
        items={crumbs}
        pageName={
          demoIntro.standaloneHeading
            ? demoIntro.heading
            : `${entry.heading} ${CASE_GUIDE_TITLE_SUFFIX}`
        }
      />
      <article className={styles.shell + ' ' + styles.detailShell}>
        <LibraryBreadcrumbs items={crumbs} />
        <CaseWorkspace
          key={entry.slug}
          example={caseWorkspaceData(
            example,
            entries.map((row) => row.slug),
          )}
          intro={demoIntro}
        />
        <Editorial entry={entry} detail />
        <LibraryConnection workflow={example.publicSlug} />
        {casesWithWorkflowCta.has(example.publicSlug) && (
          <aside className={styles.workflowCta} aria-label="Try this workflow">
            <p>Use this workflow with your own project files.</p>
            <CaseTryLink href={demoIntro.tryHref} placement="workflow" />
          </aside>
        )}
        {related.length > 0 && (
          <section className={styles.related} aria-labelledby="related-cases">
            <h2 id="related-cases">Related use cases</h2>
            <CountedLibraryCards
              cards={related.map(searchable)}
              label="Related use cases"
              heading="h3"
            />
          </section>
        )}
      </article>
    </main>
  )
}

export async function LibraryPage({ slug }: { slug: string }) {
  const filter = USECASE_FILTERS.find((f) => f.slug === slug)
  const example = findUseCaseExample(slug)
  if (!filter && !example) notFound()
  const stable = example?.slug || slug
  const entries = await getUseCaseLibrary(stable)
  const entry = entries.find((row) => row.slug === stable)
  if (!entry) notFound()
  return filter ? (
    <Collection entry={entry} entries={entries} filter={filter} />
  ) : (
    <Detail entry={entry} entries={entries} example={example!} />
  )
}
