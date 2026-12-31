import Link from 'next/link'
import { preload } from 'react-dom'
import { supplementFor } from '@/lib/site/free-library-supplements'
import { EmailReader, EmailSnippet } from './EmailReader'
import { pageSize } from '@/lib/site/free-library-pagination'
import { LibraryConnection } from '../LibraryConnection'
import { cardFor, catalogue, coverFor } from '@/lib/site/free-library-cards'
import { selectCards } from '@/lib/site/free-library-browse'
import { matchesResourceType } from '@/lib/site/free-library-search'
import type { CSSProperties, ReactNode } from 'react'
import {
  activeScenarios,
  assetFor,
  bySlug,
  collection,
  credit,
  detailSchema,
  collectionInfo,
  orderResources,
  libraryModifiedAt,
  listingContext,
  pathFor,
  resources,
  root,
  scenarioFor,
  scenarioPath,
  scenarioResources,
  scenarioContext,
  stageLinks,
  typeKey,
  type Collection,
  type LibraryQuery,
  type Resource,
  type Scenario,
  type SkillEntry,
} from '@/lib/site/free-library'
import {
  Card,
  Cover,
  CoverMotion,
  DetailActions,
  DownloadFeedback,
  FormatMark,
  CopySkill,
  FilterResources,
  CollectionHeading,
  Gallery,
  ResourceAction,
  ResourceViewed,
  ShareResource,
} from './FreeLibraryControls'
import { IconArrow, IconChevron, IconDownload } from './icons'
import { fileFormat } from '@/lib/site/free-library-formats'
import { OFFICIAL_PRODUCT_AUTH_URL } from '@/lib/site/official-site'
import '../library-chrome.css'
import './free-library.css'
import './EmailReader.css'
import './latin.css'

// Keep the same cached web fonts across the library and the rest of the site.
function preloadLibraryFonts() {
  for (const name of ['font-210', 'font-109']) {
    preload(`/assets/fonts/${name}.woff2`, {
      as: 'font',
      type: 'font/woff2',
      crossOrigin: 'anonymous',
    })
  }
}

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)
const ev = (item: Resource) => ({ slug: item.slug, stage: item.stage, format: item.format })
const tint = (item: Resource) => ({ '--tint': scenarioFor(item).tint }) as CSSProperties

function Schema({ value }: { value: unknown }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(value).replace(/</g, '\\u003c') }}
    />
  )
}

function Crumbs({ trail }: { trail: { name: string; href?: string }[] }) {
  return (
    <nav className="fl-crumb" aria-label="Breadcrumb">
      {trail.map((step, i) => (
        <span key={step.name}>
          {i > 0 && (
            <span aria-hidden="true" className="fl-crumb-sep">
              /
            </span>
          )}
          {step.href ? (
            <Link prefetch={false} href={step.href}>
              {step.name}
            </Link>
          ) : (
            <span aria-current="page">{step.name}</span>
          )}
        </span>
      ))}
    </nav>
  )
}

function CoverWaterfall({ items }: { items: Resource[] }) {
  const columns = [items.filter((_, i) => i % 2 === 0), items.filter((_, i) => i % 2 === 1)]
  return (
    <CoverMotion>
      {columns.map((column, c) => (
        <div className={'fl-wf-col fl-wf-col-' + c} key={c}>
          <div className="fl-wf-track">
            {[...column, ...column].map((item, i) => (
              <div className="fl-wf-item" key={item.slug + i}>
                <Cover item={coverFor(item)} slot="wall" priority={i === (c ? column.length : 0)} />
              </div>
            ))}
          </div>
        </div>
      ))}
    </CoverMotion>
  )
}

function CollectionCard({ stage }: { stage?: string }) {
  return (
    <section className="fl-collection" aria-labelledby="fl-collection">
      <div className="fl-collection-copy">
        <h2 id="fl-collection">Inspect a finished deliverable before you draft your own</h2>
        <p>
          {stage === 'all' ? (
            <>
              Follow one buyer requirement from the{' '}
              <Link prefetch={false} href="/use-cases-library/rfp-compliance-matrix">
                RFP compliance matrix example
              </Link>{' '}
              to the{' '}
              <Link prefetch={false} href="/use-cases-library/solution-proposal">
                Technical Proposal example
              </Link>
              . See how the team documents a product gap.
            </>
          ) : stage === 'rfp-security-compliance' ? (
            <>
              See how the{' '}
              <Link prefetch={false} href="/use-cases-library/rfp-compliance-matrix">
                RFP compliance matrix example
              </Link>{' '}
              separates buyer questions from contract terms. Use the{' '}
              <Link prefetch={false} href="/resources/rfp-compliance-matrix-template">
                Excel matrix
              </Link>{' '}
              and{' '}
              <Link prefetch={false} href="/resources/rfi-response-workbook-and-clarification-log">
                clarification log
              </Link>
              .
            </>
          ) : stage === 'proposal-sow-handoff' ? (
            <>
              Review the{' '}
              <Link prefetch={false} href="/use-cases-library/solution-proposal">
                Technical Proposal example
              </Link>
              , define{' '}
              <Link
                prefetch={false}
                href="/resources/deliverable-expectations-and-acceptance-criteria"
              >
                acceptance criteria
              </Link>{' '}
              in the SOW and carry approved commitments into the{' '}
              <Link prefetch={false} href="/resources/presales-implementation-handoff">
                delivery handoff
              </Link>
              .
            </>
          ) : (
            'Worked examples show the structure, assumptions, and detail level a live deal needs. Browse presales use cases and ten stages to match your current task.'
          )}
        </p>
        <Link prefetch={false} className="fl-btn fl-btn-light" href="/use-cases-library">
          View presales use cases across deal stages <IconArrow />
        </Link>
      </div>
      <nav aria-label="Free Library by stage">
        <h3>Browse by stage</h3>
        <ul>
          {activeScenarios().map((entry) => (
            <li key={entry.slug}>
              <Link prefetch={false} href={scenarioPath(entry.slug)}>
                {entry.label}
                <IconChevron />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </section>
  )
}

const typeOptions = [
  { key: 'template', label: 'Templates' },
  { key: 'skill', label: 'AI skills' },
  { key: 'guide', label: 'Guides' },
  { key: 'example', label: 'Examples' },
]
/* One browse model everywhere: stage = a page (crawlable link), format and search = in-page filters. */
function previewStack(items: Resource[]) {
  const chosen = items.filter((r) => r.stageHero).sort((a, b) => a.stageHero! - b.stageHero!)
  if (chosen.length === 3) return chosen
  const sorted = [...items].sort((a, b) => (a.hero || 99) - (b.hero || 99))
  const selected: Resource[] = []
  for (const item of sorted) {
    if (!selected.some((r) => r.sub === item.sub || r.previewFormat === item.previewFormat))
      selected.push(item)
    if (selected.length === 3) break
  }
  return [...selected, ...sorted.filter((item) => !selected.includes(item))].slice(0, 3)
}

function StageCard({ scenario, preset }: { scenario: Scenario; preset: string }) {
  const items = scenarioResources(scenario.slug).filter((item) =>
    matchesResourceType(typeKey(item), preset),
  )
  const href = scenarioPath(scenario.slug) + (preset ? '?type=' + preset : '')
  function topicHref(code: string) {
    if (!preset) return href + '#' + code.replace('.', '-')
    // Filtered stages have a paginated grid. Point to the first matching
    // card in that grid, even when the task starts beyond page one.
    const start = items.findIndex((item) => item.sub === code)
    const page = Math.floor(start / pageSize) + 1
    return href + (page > 1 ? '&page=' + page : '') + '#item-' + items[start].slug
  }
  const stack = previewStack(items)
  const subs = scenario.subs.filter((x) => items.some((i) => i.sub === x.code))
  return (
    <article className="fl-stage-card" style={{ '--tint': scenario.tint } as CSSProperties}>
      <Link
        prefetch={false}
        href={href}
        className="fl-stage-card-media"
        tabIndex={-1}
        aria-hidden="true"
      >
        {stack.map((item, i) => (
          <div className={'fl-mini fl-mini-' + i} key={item.slug}>
            <Cover item={coverFor(item)} slot="mini" />
          </div>
        ))}
      </Link>
      <div className="fl-stage-card-body">
        <h3>
          <Link prefetch={false} href={href}>
            {scenario.label}
          </Link>
        </h3>
        <p>
          {items.length} {items.length === 1 ? 'resource' : 'resources'}
        </p>
        <ul>
          {subs.map((x) => (
            <li key={x.code}>
              <Link prefetch={false} href={topicHref(x.code)}>
                {x.name}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </article>
  )
}

/* One browse model everywhere: stage = a page (crawlable link), type = page or filter, search = in place.
   Home shows a curated start, stage entry cards, then one paged grid; stage pages list every resource by sub-topic. */
function Library({
  context,
  items,
  current,
  stage,
  params,
  preset = '',
  allHref = root,
}: {
  context: ReturnType<typeof listingContext>
  items: Resource[]
  current: string
  stage?: Scenario
  params: LibraryQuery
  preset?: string
  allHref?: string
}) {
  const all = orderResources(items)
  const groups = stage ? [] : stageLinks(preset)
  const stages = [
    { key: '', label: 'All', href: allHref, current: current === root },
    ...activeScenarios().map((sc) => ({
      key: sc.slug,
      label: sc.name,
      href: scenarioPath(sc.slug),
      current: current === sc.slug,
    })),
  ]
  const formats = typeOptions
    .map((t) => ({
      key: t.key,
      label: t.label,
      count: (stage ? resources : all).filter((i) => matchesResourceType(typeKey(i), t.key)).length,
    }))
    .filter((t) => t.count > 0)
  const first = (s?: string | string[]) => (Array.isArray(s) ? s[0] : s)
  const { version, rows } = catalogue()
  const initial = selectCards(
    rows,
    {
      rawPage: first(params.page) ?? null,
      query: first(params.q) || '',
      type: formats.find((f) => f.key === first(params.type))?.key || preset,
    },
    preset,
    stage?.slug || '',
  )
  const sections = stage
    ? stage.subs
        .filter((x) => all.some((i) => i.sub === x.code))
        .map((x) => ({ key: x.code, title: x.name, text: x.text }))
    : []
  const featured =
    stage || preset ? [] : all.filter((i) => i.featured).sort((a, b) => a.featured - b.featured)
  const intro = stage ? null : (
    <>
      {featured.length > 0 && !preset && (
        <section className="fl-group" aria-labelledby="fl-start">
          <header className="fl-group-head">
            <div>
              <h2 id="fl-start">Start here</h2>
              <p>Start from six examples covering discovery, an RFP matrix, or a TCO workbook.</p>
            </div>
          </header>
          <div className="fl-grid">
            {featured.map((item) => (
              <Card key={item.slug} item={cardFor(item)} />
            ))}
          </div>
        </section>
      )}
      <section className="fl-group" aria-labelledby="fl-stages">
        <header className="fl-group-head">
          <div>
            <h2 id="fl-stages">Browse by stage</h2>
            <p>
              {preset
                ? 'Choose a stage to see the matching ' +
                  (preset === 'skill' ? 'AI skills.' : 'templates and guides.')
                : 'Find resources for discovery, proposals, delivery and account reviews.'}
            </p>
          </div>
        </header>
        <div className="fl-stage-cards">
          {groups.map((sc) => (
            <StageCard key={sc.slug} scenario={sc} preset={preset} />
          ))}
        </div>
      </section>
    </>
  )
  return (
    <FilterResources
      context={context}
      stages={stages}
      formats={formats}
      sections={sections}
      preset={preset}
      intro={intro}
      allTitle={
        preset === 'template'
          ? 'All templates'
          : preset === 'skill'
            ? 'All AI skills'
            : 'All resources'
      }
      typeLinks={{
        '': root,
        template: collection.templates.path,
        skill: collection['ai-skills'].path,
        guide: root + '?type=guide',
        example: root + '?type=example',
      }}
      stage={stage?.slug || ''}
      initial={initial}
      version={version}
      placeholder={stage ? 'Search in ' + stage.label : 'Search templates, AI skills and guides'}
    />
  )
}

function LibraryTrial() {
  return (
    <a
      className="fl-btn fl-btn-primary fl-library-trial"
      href={OFFICIAL_PRODUCT_AUTH_URL}
      data-analytics-event="official_cta_clicked"
      data-analytics-placement="hero"
      data-analytics-cta-id="free_library_hero_try_free"
      data-analytics-target-path="/auth"
    >
      Try Noumi Free <IconArrow size={18} />
    </a>
  )
}

export function FreeLibraryPage({ kind, params }: { kind: Collection; params: LibraryQuery }) {
  preloadLibraryFonts()
  const page = collection[kind]
  const info = collectionInfo(kind, params)
  const preset = kind === 'templates' ? 'template' : kind === 'ai-skills' ? 'skill' : ''
  const rank = (r: Resource) => (kind === 'all' ? r.hero : r.typeHero || 0)
  const wall = resources
    .filter((r) => rank(r) && r.cover && page.kinds.includes(r.kind))
    .sort((a, b) => rank(a) - rank(b))
  return (
    <DownloadFeedback>
      <main className="fl-page fl-catalogue" data-free-library={kind}>
        <header className="fl-hero">
          <div className="fl-aura" aria-hidden="true" />
          <div className="fl-shell fl-hero-grid">
            <div className="fl-hero-copy">
              {kind !== 'all' ? (
                <Crumbs trail={[{ name: 'Free Library', href: root }, { name: page.nav }]} />
              ) : (
                <div className="fl-crumb fl-crumb-space" aria-hidden="true" />
              )}
              <CollectionHeading
                title={page.title}
                description={page.description}
                pageTitle={info.page ? info.heading : undefined}
                pageDescription={info.page ? info.description : undefined}
              />
              <LibraryTrial />
            </div>
            <CoverWaterfall items={wall} />
          </div>
        </header>
        <div className="fl-shell">
          <Library
            context={listingContext(kind, params)}
            params={params}
            items={resources}
            current={root}
            preset={preset}
            allHref={page.path}
          />
          <section className="fl-kinds" aria-labelledby="fl-kinds">
            <h2 id="fl-kinds">Four ways to reuse a resource</h2>
            <dl>
              <div>
                <dt>
                  <Link prefetch={false} href={collection.templates.path}>
                    Editable templates
                  </Link>
                </dt>
                <dd>
                  {kind === 'all'
                    ? 'Customize an Excel, Word, PowerPoint or diagram template by replacing the sample data with your own.'
                    : 'Open an editable Excel, Word, PowerPoint, or diagram template and replace sample data with your deal inputs.'}
                </dd>
              </div>
              <div>
                <dt>
                  <Link prefetch={false} href={collection['ai-skills'].path}>
                    AI skills
                  </Link>
                </dt>
                <dd>
                  {kind === 'all'
                    ? 'Use an AI skill in Claude with the supplied ZIP, or copy its instructions into ChatGPT, Gemini or Codex.'
                    : 'Get a ZIP with SKILL.md and worked examples for Claude, or copy instructions into ChatGPT, Gemini, or Codex.'}
                </dd>
              </div>
              <div>
                <dt>
                  <Link prefetch={false} href={root + '?type=guide#browse'}>
                    Guides
                  </Link>
                </dt>
                <dd>
                  {kind === 'all' ? (
                    <>
                      Use the{' '}
                      <Link prefetch={false} href={pathFor('nist-ai-600-1-generative-ai-profile')}>
                        NIST Generative AI Profile
                      </Link>{' '}
                      to review AI risks and the Microsoft Entra guide to check provisioning.
                    </>
                  ) : (
                    <>
                      Follow a worked exercise to improve an RFP answer, or check the{' '}
                      <Link prefetch={false} href={pathFor('nist-ai-600-1-generative-ai-profile')}>
                        NIST Generative AI Profile
                      </Link>{' '}
                      during a review.
                    </>
                  )}
                </dd>
              </div>
              <div>
                <dt>
                  <Link prefetch={false} href={root + '?type=example#browse'}>
                    Examples
                  </Link>
                </dt>
                <dd>
                  See how a team justifies an upgrade, compares pricing options or documents a
                  handoff.
                </dd>
              </div>
            </dl>
          </section>
          <CollectionCard stage={kind} />
        </div>
      </main>
    </DownloadFeedback>
  )
}

export function FreeScenarioPage({
  scenario,
  params = {},
}: {
  scenario: Scenario
  params?: LibraryQuery
}) {
  preloadLibraryFonts()
  const items = scenarioResources(scenario.slug)
  const stack = previewStack(items)
  return (
    <DownloadFeedback>
      <main
        className="fl-page fl-catalogue fl-scenario"
        data-free-library="scenario"
        data-scenario={scenario.slug}
        style={{ '--tint': scenario.tint } as CSSProperties}
      >
        <header className="fl-hero fl-hero-stage">
          <div className="fl-aura" aria-hidden="true" />
          <div
            className={'fl-shell fl-stage-hero-grid' + (stack.length ? '' : ' fl-stage-hero-solo')}
          >
            <div>
              <Crumbs trail={[{ name: 'Free Library', href: root }, { name: scenario.label }]} />
              <h1>{scenario.title}</h1>
              <p className="fl-lead">{scenario.lead}</p>
              <LibraryTrial />
            </div>
            {stack.length > 0 && (
              <div className="fl-stack" aria-hidden="true" data-count={stack.length}>
                {stack.map((item, i) => (
                  <div className={'fl-stack-item fl-stack-' + i} key={item.slug}>
                    <Cover
                      item={coverFor(item)}
                      slot="stack"
                      priority={i === (stack.length > 1 ? 1 : 0)}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </header>
        <div className="fl-shell">
          <Library
            context={scenarioContext(scenario, items)}
            params={params}
            items={items}
            current={scenario.slug}
            stage={scenario}
          />
          <section className="fl-steps" aria-labelledby="fl-steps">
            <h2 id="fl-steps">How this stage works</h2>
            <ol>
              {scenario.steps.map((step) => (
                <li key={step.heading}>
                  <h3>{step.heading}</h3>
                  <p>{step.text}</p>
                </li>
              ))}
            </ol>
          </section>
          <CollectionCard stage={scenario.slug} />
        </div>
      </main>
    </DownloadFeedback>
  )
}

function SkillFiles({
  entries,
  folder,
  item,
}: {
  entries: SkillEntry[]
  folder: string
  item: Resource
}) {
  return (
    <ul>
      {entries.map((entry) => (
        <li key={entry.name}>
          {entry.type === 'folder' ? (
            <details open>
              <summary>{entry.name}/</summary>
              <SkillFiles item={item} entries={entry.entries} folder={folder + '/' + entry.name} />
            </details>
          ) : (
            <>
              {entry.download ? (
                <ResourceAction
                  item={ev(item)}
                  action="download"
                  placement="file"
                  className=""
                  href={assetFor(folder + '/' + entry.name)}
                >
                  {entry.name}
                </ResourceAction>
              ) : (
                <a href={assetFor(folder + '/' + entry.name)}>{entry.name}</a>
              )}
              <span>{entry.summary}</span>
            </>
          )}
        </li>
      ))}
    </ul>
  )
}

// These paths come from the reviewed catalog. scripts/build-skill-files.py checks
// the ZIP against that list and publishes only the allowed text formats.
const packageMember =
  /^(?:(?:[A-Za-z0-9_-]+|\.copilot-tracking)\/)*(?:LICENSE|[A-Za-z0-9_-]+\.(?:md|json|yml|txt|sql|py))$/

function SkillDownloads({ item }: { item: Resource }) {
  const { slug, skill } = item
  if (!skill || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return null
  const files = skill.files.filter((path) => path.length <= 240 && packageMember.test(path))
  // A standalone download loses the directory that separates exercise A from B.
  const baseName = (path: string) => path.slice(path.lastIndexOf('/') + 1).toLowerCase()
  const counts = new Map<string, number>()
  for (const path of files) counts.set(baseName(path), (counts.get(baseName(path)) ?? 0) + 1)
  const groups: Record<string, string[]> = {
    'Skill instructions': [],
    'Practice inputs': [],
    'Sample results': [],
    'Run history': [],
    'Supporting files': [],
  }
  for (const path of files) {
    const group =
      path === skill.entry || path === 'START.md' || path === 'CHECKS.md'
        ? 'Skill instructions'
        : path.startsWith('exercises/') || path.startsWith('inputs/')
          ? 'Practice inputs'
          : path.startsWith('results/')
            ? path.includes('/history/') || path === 'results/runs.json'
              ? 'Run history'
              : 'Sample results'
            : 'Supporting files'
    groups[group].push(path)
  }
  return (
    <details className="fl-file-tree fl-package">
      <summary>
        Download individual files ({files.length})<IconChevron />
      </summary>
      {Object.entries(groups).map(([name, paths]) => {
        if (!paths.length) return null
        const list = (
          <ul aria-label={name}>
            {paths.map((path) => {
              // Avoid hidden directories and keep asset_id within the 96-character limit.
              const asset = path
                .replace('.copilot-tracking/', 'copilot-tracking/')
                .replace(/^.+?\/(references|templates)\//, '$1/')
              const format = path.match(/\.([a-z]+)$/)?.[1].toUpperCase() ?? 'TXT'
              return (
                <li key={path}>
                  <ResourceAction
                    item={{ ...ev(item), format }}
                    action="download"
                    placement="file"
                    className="fl-package-file"
                    saveAs={
                      (counts.get(baseName(path)) ?? 0) > 1
                        ? path.replace(/^\./, '').replaceAll('/', '-')
                        : undefined
                    }
                    notice={{ kind: 'skill', shareSource: item.shareParam }}
                    label={'Download ' + path}
                    href={assetFor(slug + '/package/' + asset)}
                  >
                    <bdi title={path}>{path}</bdi>
                    <IconDownload />
                  </ResourceAction>
                </li>
              )
            })}
          </ul>
        )
        return paths.length > 12 ? (
          <details key={name}>
            <summary>
              {name} ({paths.length})<IconChevron />
            </summary>
            {list}
          </details>
        ) : (
          <div key={name}>
            <p>{name}</p>
            {list}
          </div>
        )
      })}
    </details>
  )
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section className="fl-sec" aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      {children}
    </section>
  )
}

const federalScreen = [
  {
    clause: 'C.3.2, p. 12',
    section: 'Scope of work',
    check: 'Technical fit, 4 of 5 provisionally',
    evidence:
      'The draft staffing and migration plan covers the required work. Confirm weekend cutover coverage.',
    owner: 'Solutions lead',
    due: 'Feb 9, 2027, noon ET',
  },
  {
    clause: 'L.2.1, p. 28',
    section: 'Proposal instructions',
    check: 'Hard gate: eligible contract holder at submission',
    evidence:
      'Check the contracting office’s eligible-holder list. For this example, the solicitation limits submissions to eligible prime contract holders.',
    owner: 'Contracts lead',
    due: 'Feb 8, 2027, noon ET',
  },
  {
    clause: 'M.2.2, p. 34',
    section: 'Evaluation factors',
    check: 'Past performance, 3 of 5 provisionally',
    evidence:
      'Two relevant projects are on file. Confirm the reference contact for the most comparable project before finalizing the score.',
    owner: 'Proposal lead',
    due: 'Feb 10, 2027, noon ET',
  },
]

function FederalRfpScreen({ item, download }: { item: Resource; download: string }) {
  return (
    <section className="fl-federal-screen" aria-labelledby="first-pass-federal-rfp-review">
      <h3 id="first-pass-federal-rfp-review">First-pass federal RFP review</h3>
      <p>
        For a federal RFP that follows the{' '}
        <a href="https://www.acquisition.gov/far/15.204-1">FAR uniform contract format</a>, read
        Section C for the work, Section L for proposal instructions, and Section M for evaluation
        factors. Write down the clause, evidence, owner, and deadline before you score the bid.
      </p>
      <div
        className="fl-federal-table"
        tabIndex={0}
        role="region"
        aria-label="First-pass federal RFP screening example"
      >
        <table>
          <caption>
            Fictional RFP: Records Modernization Services, RM-027. Proposals due Feb 12, 2027, at 2
            p.m. ET.
          </caption>
          <thead>
            <tr>
              <th scope="col">Clause and page</th>
              <th scope="col">Gate or scoring item</th>
              <th scope="col">Evidence or gap</th>
              <th scope="col">Owner and deadline</th>
            </tr>
          </thead>
          <tbody>
            {federalScreen.map((row) => (
              <tr key={row.clause}>
                <th scope="row">
                  {row.clause}
                  <span>{row.section}</span>
                </th>
                <td>{row.check}</td>
                <td>{row.evidence}</td>
                <td>
                  {row.owner}
                  <span>{row.due}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        In the Word worksheet, put L.2.1 in the veto checks. Use the evidence from C.3.2 and M.2.2
        to support the relevant internal scores. The ratings above use the scorecard’s 1-to-5 scale.
      </p>
      <ul className="fl-federal-decisions">
        <li>
          <strong>No-Bid.</strong> If Contracts confirms the company is ineligible under L.2.1 at
          submission, stop the bid.
        </li>
        <li>
          <strong>Conditional Bid.</strong> If Contracts confirms eligibility and the team can close
          the cutover and reference gaps by their internal deadlines, continue preliminary work.
          Recheck the scores and obtain the required sign-off before submission.
        </li>
      </ul>
      <p>
        If you proceed with conditions, use the{' '}
        <Link prefetch={false} href={pathFor('rfp-compliance-matrix-template')}>
          Excel RFP compliance matrix
        </Link>{' '}
        to track each open requirement, its owner, and the evidence due before submission. Record
        any questions for the buyer in the{' '}
        <Link prefetch={false} href={pathFor('rfi-response-workbook-and-clarification-log')}>
          RFI clarification log
        </Link>
        . If the bid also depends on a price exception, document the proposed terms in a{' '}
        <Link prefetch={false} href={pathFor('deal-desk-approval-request-template')}>
          deal desk approval request
        </Link>{' '}
        before sending a quote.
      </p>
      <div className="fl-skill-actions">
        <ResourceAction
          item={ev(item)}
          action="download"
          placement="worked_example"
          notice={{ title: item.title, kind: item.kind, shareSource: item.shareParam }}
          href={assetFor(download)}
        >
          Download the Bid/No-Bid Word Template <IconDownload />
        </ResourceAction>
      </div>
    </section>
  )
}

const dealDeskExample = [
  [
    'Request summary',
    'State the decision, owner, deadline, and status.',
    'Morgan Lee requests a 10% price exception for Northbank Tools. Decision due Jan 15, 2027, at 5 p.m. ET. Status: Pending.',
  ],
  [
    'Opportunity and deal history',
    'Record the opportunity ID, sales stage, and last buyer milestone.',
    'CRM NB-024 is in commercial review. The buyer confirmed the scope in discovery on Jan 12 and is reviewing Quote Q-017 v2.',
  ],
  [
    'Current pricing and requested exception',
    'Compare both prices on the same term and currency.',
    'Q-017 v2, 12 months: USD 120,000 current price and USD 108,000 requested price. Reduction: USD 12,000 (10%).',
  ],
  [
    'Customer requirement and rationale',
    'Cite where and when the buyer stated the requirement.',
    'Discovery notes §4, Jan 12, 2027: the buyer capped first-year spend at USD 110,000 and requested SSO and weekday support. The proposed price fits the cap.',
  ],
  [
    'Scope, assumptions, and alternatives',
    'Show what stays in scope and what to offer if declined.',
    'Keep SSO and weekday support. Apply the exception to this 12-month quote only. If declined, use standard pricing or offer a separately scoped option.',
  ],
  [
    'Evidence and open checks',
    'List the source records and give each open check an owner and deadline.',
    'Use CRM NB-024, Q-017 v2 line 1, and discovery notes §4. Finance verifies the margin floor before the Jan 15 decision deadline.',
  ],
  [
    'Approval and release',
    'Record the decision and conditions before the release owner sends the quote.',
    'Deal Desk records the decision after Finance verifies the margin. The request remains pending. Morgan Lee holds the quote until approval is recorded.',
  ],
]

function DealDeskWorkedExample({
  item,
  example,
}: {
  item: Resource
  example: NonNullable<Resource['companion']>
}) {
  return (
    <section
      id="worked-example"
      className="fl-deal-desk-example fl-sec"
      aria-labelledby="deal-desk-example-title"
    >
      <h2 id="deal-desk-example-title">{example.sectionTitle}</h2>
      <p>
        Use this fictional request to see what goes in each field and what the approver needs before
        the quote can go out.
      </p>
      <table>
        <thead>
          <tr>
            <th scope="col">Word field and what to enter</th>
            <th scope="col">Northbank Tools example</th>
          </tr>
        </thead>
        <tbody>
          {dealDeskExample.map(([field, guidance, value]) => (
            <tr key={field}>
              <th scope="row">
                {field}
                <span>{guidance}</span>
              </th>
              <td>{value}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="fl-skill-actions">
        <ResourceAction
          item={{ ...ev(item), format: example.format }}
          action="download"
          placement="worked_example"
          notice={{ title: item.title, kind: item.kind, shareSource: example.shareParam }}
          className="fl-btn fl-btn-secondary"
          href={assetFor(example.file)}
        >
          {example.label} <IconDownload />
        </ResourceAction>
      </div>
    </section>
  )
}

function sourceLinkLabel(href: string) {
  if (href === 'https://github.com/rust-lang/rfcs') return 'Rust RFCs'
  if (href === 'https://www.acquisition.gov/far/52.212-1') return 'FAR 52.212-1'
  if (href.endsWith('/copyright/')) return 'Copyright notice'
  if (href.endsWith('/Conditions.html')) return 'Conditions of use'
  return 'Licence text'
}

// The full byline, copyright and citation stay with the source notes below.
function fileFacts(item: Resource) {
  const { source, companion, format, kind } = item
  const file = fileFormat(format)
  const fromPublisher = source && !source.license.startsWith('Method ')
  let by = fromPublisher ? source.by : null
  if (by && item.edition) {
    by =
      kind === 'skill'
        ? credit(item)
        : by
            .split(' · ')[0]
            .replace(/^(?:Copyright )?(?:© )?(?:[0-9]{4} )?/, '')
            .replace(
              /^seL4 Project .*Copyright Rust Language Community\.$/,
              'seL4 Project / Rust Language Community',
            )
            .replace(
              /^The State of Queensland [0-9]{4} \(Queensland Government\)$/,
              'Queensland Government',
            )
  }

  let description = file.name
  if (companion) {
    if (companion.format !== format)
      description = `${file.label} + ${companion.author} ${companion.format}`
    else if (item.edition && kind === 'guide') description = `${file.label} (guide + example)`
    else if (item.edition && kind === 'example') description = `${file.label} (case + analysis)`
    else description = `${file.label} (blank + example)`
  }
  return { description, by, licence: fromPublisher ? source.license : 'Free to use and adapt' }
}

function ExampleBridge({
  item,
  example,
}: {
  item: Resource
  example: { bridgePrompt?: string; bridgeCta?: string }
}) {
  return (
    <aside className="library-connection fl-companion-bridge">
      <span>{example.bridgePrompt ?? 'Preparing a review from customer architecture docs?'}</span>
      <a
        href={OFFICIAL_PRODUCT_AUTH_URL}
        data-analytics-event="free_resource_try_clicked"
        data-analytics-action="try"
        data-analytics-resource-id={item.slug}
        data-analytics-resource-format={item.format}
        data-analytics-resource-stage={item.stage}
        data-analytics-cta-id="free_resource_worked_example_try_noumi"
        data-analytics-placement="worked_example"
      >
        <span>{example.bridgeCta ?? 'Pre-fill readiness checklists in Noumi'}</span>
        <IconArrow size={15} />
      </a>
    </aside>
  )
}

function ResourceLead({ item }: { item: Resource }) {
  const lead = item.edition?.lead ?? item.description
  const extra = supplementFor(item.slug)
  if (extra?.jumpLabel && extra.files?.length) {
    return (
      <>
        {lead}{' '}
        <a className="fl-jump-file" href="#fl-included">
          {extra.jumpLabel}
        </a>
        .
      </>
    )
  }
  const jump: Record<string, string> = {
    'software-proposal-template': 'SaaS',
    'consulting-proposal-template': 'Excel',
    'it-equipment-bill-of-materials-template': 'separate BOQ',
  }
  const label = jump[item.slug]
  if (!label || !lead.includes(label) || !extra?.files?.length) return lead
  const start = lead.indexOf(label)
  return (
    <>
      {lead.slice(0, start)}
      <a className="fl-jump-file" href="#fl-included">
        {label}
      </a>
      {lead.slice(start + label.length)}
    </>
  )
}

function contextText(item: Resource, text: string) {
  const links = (item.contextLinks ?? [])
    .map((link) => ({ ...link, from: text.indexOf(link.label) }))
    .filter((link) => link.from >= 0)
    .sort((a, b) => a.from - b.from)
  if (!links.length) return text
  let start = 0
  const content = links.flatMap(({ label, slug, from }) => {
    const before = text.slice(start, from)
    start = from + label.length
    return [
      before,
      <Link key={slug} prefetch={false} href={pathFor(slug)}>
        {label}
      </Link>,
    ]
  })
  return (
    <span>
      {content}
      {text.slice(start)}
    </span>
  )
}

export function Supplements({
  item,
  extra,
}: {
  item: Resource
  extra: ReturnType<typeof supplementFor>
}) {
  if (!extra) return null
  const files = extra.files ?? []
  const tree =
    item.slug === 'swimlane-diagram-template'
      ? files.filter((file) => file.path.includes('network-tree'))
      : []
  const groups = [
    {
      id: 'fl-included',
      title: 'Included files',
      files: files.filter((file) => !tree.includes(file)),
    },
    { id: 'fl-network-tree', title: 'Network tree', files: tree },
  ]
  return (
    <>
      {extra.copyEmail && (
        <Section
          id="fl-email"
          title={
            item.slug === 'project-meeting-minutes-template'
              ? 'Confirmation email'
              : 'Invitation email'
          }
        >
          <EmailSnippet item={ev(item)} letter={extra.copyEmail} />
        </Section>
      )}
      {groups.map(
        (group) =>
          group.files.length > 0 && (
            <Section key={group.id} id={group.id} title={group.title}>
              <div className="fl-supplements">
                {group.files.map((file) => {
                  const resource = { ...ev(item), format: file.format }
                  const filename = file.path.split('/').pop()!
                  // Older records use the complete download action as a file label.
                  const label = cap(
                    file.label.replace(/^Download (?:the )?/i, '').replace(/ \([A-Z0-9]+\)$/, ''),
                  )
                  return (
                    <div className="fl-supplement" key={file.path}>
                      <h3>
                        <FormatMark format={file.format} />
                        {label}
                      </h3>
                      <p>{file.summary}</p>
                      <ResourceAction
                        item={resource}
                        action="download"
                        placement="file"
                        className="fl-btn fl-btn-secondary"
                        notice={{
                          kind: item.kind,
                          title: item.title,
                          shareSource: item.shareParam ?? item.companion?.shareParam,
                        }}
                        href={assetFor(file.path)}
                        label={'Download ' + label + ' (' + file.format + ')'}
                      >
                        Download {file.format} <IconDownload />
                      </ResourceAction>
                      {file.pages.length > 0 && (
                        <details>
                          <summary aria-label={'Preview ' + label}>
                            Preview <IconChevron />
                          </summary>
                          <Gallery
                            deferred
                            hasCompactPreview={false}
                            item={resource}
                            pages={file.pages.map(assetFor)}
                            alts={file.pageAlts}
                            sizes={file.pageSizes}
                            labels={file.pageLabels}
                            chrome={{ file: filename, format: file.format, activeSheet: null }}
                          />
                        </details>
                      )}
                    </div>
                  )
                })}
              </div>
            </Section>
          ),
      )}
    </>
  )
}

export function FreeResourcePage({ item }: { item: Resource }) {
  preloadLibraryFonts()
  const isEmail = item.format === 'Email'
  const extra = supplementFor(item.slug)
  const isDealDesk = item.slug === 'deal-desk-approval-request-template'
  const scenario = scenarioFor(item)
  const updated = libraryModifiedAt(pathFor(item.slug))
  const facts = fileFacts(item)
  const comparison = item.edition?.comparison
  const next = bySlug(item.next[1])!
  const related = item.related
    .map(bySlug)
    .filter((r): r is Resource => !!r && r.slug !== next.slug)
    .slice(0, 3)
  return (
    <DownloadFeedback>
      <main
        className={isEmail ? 'fl-page fl-detail fl-email' : 'fl-page fl-detail'}
        data-free-library="detail"
        data-resource-slug={item.slug}
        data-scenario={item.stage}
        style={tint(item)}
      >
        <Schema value={detailSchema(item)} />
        <ResourceViewed item={ev(item)} />
        <header className="fl-hero fl-detail-hero">
          <div className="fl-aura" aria-hidden="true" />
          <div className="fl-shell fl-crumb-row">
            <Crumbs
              trail={[
                { name: 'Free Library', href: root },
                { name: scenario.label, href: scenarioPath(scenario.slug) },
                { name: item.title },
              ]}
            />
          </div>
          <div className="fl-shell fl-detail-head">
            <h1>
              {item.title.split(/(Follow-Up)/g).map((t, i) =>
                t === 'Follow-Up' ? (
                  <span className="fl-keep" key={i}>
                    {t}
                  </span>
                ) : (
                  t
                ),
              )}
            </h1>
            <p className="fl-lead">
              <ResourceLead item={item} />
            </p>
            {item.edition && item.skill && (
              <p className="fl-prereq">
                {item.skill.tools?.some((tool) => tool.includes('Python'))
                  ? 'Run locally with ' + item.skill.tools.join(', ') + '.'
                  : 'Use an offline AI assistant that can read and write local Markdown files.'}
              </p>
            )}
            <DetailActions
              item={cardFor(item)}
              kind={item.kind}
              isThirdPartySkill={Boolean(item.source && item.kind === 'skill')}
              companion={
                item.companion && {
                  label: item.companion.label,
                  file: item.companion.file,
                  format: item.companion.format,
                  shareParam: item.companion.shareParam,
                  originalLabel:
                    item.slug === 'software-proposal-template'
                      ? 'Download general template (DOCX)'
                      : item.companion.originalLabel,
                }
              }
            />
            <dl className="fl-facts">
              <div>
                <dt>Format</dt>
                <dd>
                  {!isEmail && <FormatMark format={item.format} size={16} />}
                  {facts.description}
                </dd>
              </div>
              <div>
                <dt>{isEmail ? 'Created by' : facts.by ? 'Source' : 'Made by'}</dt>
                <dd>{facts.by ?? 'Noumi'}</dd>
              </div>
              <div>
                <dt>{isEmail ? 'Includes' : 'Licence'}</dt>
                <dd>{isEmail ? item.messages?.length + ' email examples' : facts.licence}</dd>
              </div>
              <div>
                <dt>Price</dt>
                <dd>Free, no sign-up</dd>
              </div>
            </dl>
          </div>
        </header>

        <div className="fl-shell fl-detail-body">
          {isDealDesk && item.companion && (
            <DealDeskWorkedExample item={item} example={item.companion} />
          )}
          {isEmail && item.messages ? (
            <EmailReader key={item.slug} item={ev(item)} messages={item.messages} />
          ) : (
            <figure className="fl-proof">
              {item.kind === 'prompt' ? (
                <div className="fl-proof-prompt" id="fl-prompt">
                  <pre tabIndex={0} aria-label="Copy-ready prompt text">
                    {item.body}
                  </pre>
                </div>
              ) : (
                <Gallery
                  hasCompactPreview={Boolean(item.edition)}
                  item={{ slug: item.slug, stage: item.stage, format: item.format }}
                  pages={item.pages.map(assetFor)}
                  alts={item.pageAlts}
                  sizes={item.pageSizes}
                  viewHeights={item.pageViewHeights}
                  files={item.pageFiles}
                  labels={item.pageLabels}
                  chrome={{
                    file: item.previewFile,
                    format: item.previewFormat,
                    activeSheet: item.previewSheet,
                  }}
                />
              )}
              <figcaption>
                <strong>
                  {extra?.files?.length
                    ? 'Preview: '
                    : item.companion
                      ? 'Included files: '
                      : item.kind === 'skill'
                        ? 'Real output: '
                        : item.kind === 'guide'
                          ? 'Preview: '
                          : 'Worked example: '}
                </strong>
                {item.example}
              </figcaption>
            </figure>
          )}

          <article className="fl-article">
            <Section
              id="fl-what"
              title={
                item.edition?.purposeHeading ??
                cap(item.topic) +
                  (item.kind === 'skill'
                    ? ': what this AI skill does'
                    : item.kind === 'prompt'
                      ? ': when to use this prompt'
                      : item.kind === 'guide'
                        ? ': what the guide covers'
                        : ': what it is and when to use it')
              }
            >
              <p>
                {contextText(item, item.intro)}
                {item.slug === 'it-request-for-quotation-pricing-schedule' && (
                  <>
                    {' '}
                    If a quote line needs a pricing exception, include the quote version and line
                    number in the internal approval request.{' '}
                    <Link prefetch={false} href={pathFor('deal-desk-approval-request-template')}>
                      Get the Deal Desk Approval Request Template
                    </Link>
                    .
                  </>
                )}
                {item.slug === 'enterprise-it-and-cloud-rfp-response-template' && (
                  <>
                    {' '}
                    Use the{' '}
                    <Link prefetch={false} href="/resources/rfp-compliance-matrix-template">
                      Excel compliance matrix
                    </Link>{' '}
                    to check coverage and the{' '}
                    <Link
                      prefetch={false}
                      href="/resources/rfi-response-workbook-and-clarification-log"
                    >
                      clarification log
                    </Link>{' '}
                    to track open questions. See how the{' '}
                    <Link prefetch={false} href="/use-cases-library/solution-proposal">
                      Technical Proposal example
                    </Link>{' '}
                    discloses an exception.
                  </>
                )}
                {item.slug === 'rfi-response-workbook-and-clarification-log' && (
                  <>
                    {' '}
                    See how a gap in the{' '}
                    <Link prefetch={false} href="/use-cases-library/rfp-compliance-matrix">
                      RFP compliance matrix example
                    </Link>{' '}
                    leads to a buyer question. Record the reply in the{' '}
                    <Link prefetch={false} href="/resources/rfp-compliance-matrix-template">
                      Excel matrix
                    </Link>{' '}
                    and update the{' '}
                    <Link
                      prefetch={false}
                      href="/resources/enterprise-it-and-cloud-rfp-response-template"
                    >
                      Word response
                    </Link>
                    .
                  </>
                )}
                {item.slug === 'customer-reference-and-past-performance-brief' && (
                  <>
                    {' '}
                    Use the{' '}
                    <Link prefetch={false} href="/use-cases-library/solution-proposal">
                      Technical Proposal example
                    </Link>{' '}
                    to identify the scope, compare{' '}
                    <Link
                      prefetch={false}
                      href="/resources/deliverable-expectations-and-acceptance-criteria"
                    >
                      acceptance criteria
                    </Link>{' '}
                    and include approved references in the{' '}
                    <Link
                      prefetch={false}
                      href="/resources/enterprise-it-and-cloud-rfp-response-template"
                    >
                      Word response
                    </Link>
                    .
                  </>
                )}
                {item.slug === 'rfp-compliance-matrix-template' && (
                  <>
                    {' '}
                    Learn{' '}
                    <a href="https://noumi.ai/blog/how-to-use-ai-for-rfps">
                      how to use AI for RFP responses
                    </a>{' '}
                    and track unanswered questions in the{' '}
                    <Link
                      prefetch={false}
                      href="/resources/rfi-response-workbook-and-clarification-log"
                    >
                      clarification log
                    </Link>
                    .
                  </>
                )}
              </p>
              {!isEmail && item.kind === 'template' && item.body && !item.inside.length && (
                <p>{item.body}</p>
              )}
            </Section>
            {isEmail && item.emailExample && (
              <Section id="fl-worked-example" title={item.emailExample.workedTitle}>
                {item.emailExample.summary !== item.intro && <p>{item.emailExample.summary}</p>}
                <ExampleBridge item={item} example={item.emailExample} />
              </Section>
            )}
            {item.companion && !isDealDesk && (
              <Section id="fl-worked-example" title={item.companion.sectionTitle}>
                <p>{item.companion.summary}</p>
                {comparison && (
                  <table className="fl-comparison">
                    <caption>{comparison.caption}</caption>
                    <thead>
                      <tr>
                        {comparison.headers.map((heading) => (
                          <th scope="col" key={heading}>
                            {heading}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {comparison.rows.map(([label, ...values]) => (
                        <tr key={label}>
                          <th scope="row">{label}</th>
                          {values.map((value, i) => (
                            <td key={comparison.headers[i + 1]}>{value}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                {item.companion.scenario && (
                  <p className="fl-example-scenario">{item.companion.scenario}</p>
                )}
                {item.companion.items.length > 0 && (
                  <div className="fl-example-list">
                    {item.companion.items.map((entry) => {
                      const statusTone =
                        /^(fulfilled|agreed|verified|approved|mitigated|accepted|complete)$/i.test(
                          entry.status,
                        )
                          ? 'fulfilled'
                          : 'open'
                      const sevTone = /high|critical/i.test(entry.severity)
                        ? 'high'
                        : /low|standard/i.test(entry.severity)
                          ? 'low'
                          : 'medium'
                      const leftLabel = item.companion!.pillLabels?.[0] ?? 'Severity'
                      const rightLabel = item.companion!.pillLabels?.[1] ?? 'Status'
                      const fLabels = item.companion!.fieldLabels
                      const entryLabel =
                        fLabels?.entry === 'Agreed term' && statusTone === 'open'
                          ? 'Proposed term'
                          : (fLabels?.entry ?? 'Comment')
                      return (
                        <article className="fl-example-card" key={entry.row}>
                          <header className="fl-example-head">
                            <span className="fl-example-area">
                              {entry.row} · {entry.area}
                            </span>
                            <span className="fl-example-pills">
                              <span className={'fl-pill fl-pill-' + sevTone}>
                                {leftLabel}: {entry.severity}
                              </span>
                              <span className={'fl-pill fl-pill-' + statusTone}>
                                {rightLabel}: {entry.status}
                              </span>
                            </span>
                          </header>
                          <h3 className="fl-example-check">{entry.check}</h3>
                          <dl className="fl-example-fields">
                            <div>
                              <dt>{entryLabel}</dt>
                              <dd>{entry.entry}</dd>
                            </div>
                            <div>
                              <dt>{fLabels?.evidence ?? 'Evidence'}</dt>
                              <dd>{entry.evidence}</dd>
                            </div>
                            <div>
                              <dt>{fLabels?.owner ?? 'Owner & next step'}</dt>
                              <dd>
                                <strong>{entry.owner}</strong> — {entry.nextStep}
                              </dd>
                            </div>
                            {entry.blockerCriteria && entry.blockerCriteria.length > 0 && (
                              <div>
                                <dt>{fLabels?.criteria ?? 'Evidence to pass'}</dt>
                                <dd>
                                  <ul className="fl-example-criteria">
                                    {entry.blockerCriteria.map((criterion) => (
                                      <li key={criterion}>{criterion}</li>
                                    ))}
                                  </ul>
                                </dd>
                              </div>
                            )}
                          </dl>
                        </article>
                      )
                    })}
                  </div>
                )}
                <div className="fl-skill-actions">
                  <ResourceAction
                    item={{ ...ev(item), format: item.companion.format }}
                    action="download"
                    placement="worked_example"
                    notice={{
                      title: item.title,
                      kind: item.kind,
                      shareSource: item.companion.shareParam,
                    }}
                    className="fl-btn fl-btn-secondary"
                    href={assetFor(item.companion.file)}
                  >
                    {item.edition?.companionAction ??
                      (item.companion.label.startsWith('Download ')
                        ? item.companion.label
                        : `Download ${item.companion.label}`)}{' '}
                    <IconDownload />
                  </ResourceAction>
                  <ShareResource
                    item={ev(item)}
                    targetPath={pathFor(item.slug)}
                    shareSource={item.companion.shareParam}
                    placement="worked_example"
                    label="Copy link with example"
                  />
                </div>
                <ExampleBridge item={item} example={item.companion} />
              </Section>
            )}
            <Supplements item={item} extra={extra} />
            {item.inside.length > 0 && (
              <Section
                id="fl-inside"
                title={cap(item.topic) + (item.kind === 'skill' ? ' files' : ' contents')}
              >
                <ul className="fl-inside">
                  {item.inside.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </Section>
            )}
            <Section id="fl-how" title={item.howTitle || 'How to use ' + item.topic}>
              <ol className="fl-numbered">
                {item.steps.map((s) => (
                  <li key={s}>{contextText(item, s)}</li>
                ))}
              </ol>
              <h3>What to bring</h3>
              <ul className="fl-bring">
                {item.inputs.map((x) => (
                  <li key={x}>{contextText(item, x)}</li>
                ))}
              </ul>
              {isDealDesk && (
                <p>
                  Use the{' '}
                  <Link
                    prefetch={false}
                    href={pathFor('it-request-for-quotation-pricing-schedule')}
                  >
                    IT RFQ pricing schedule
                  </Link>{' '}
                  to identify the quote line under review. If the exception is declined and you
                  offer a narrower scope, use the{' '}
                  <Link
                    prefetch={false}
                    href={pathFor('enterprise-it-and-cloud-rfp-response-template')}
                  >
                    Word RFP response template
                  </Link>{' '}
                  to record what changes. If the exception is approved, use the{' '}
                  <Link
                    prefetch={false}
                    href={pathFor('commercial-proposal-drafting-from-discovery-notes')}
                  >
                    commercial proposal drafting skill
                  </Link>{' '}
                  to carry the approved price, scope, and conditions into the customer draft.
                </p>
              )}
              {item.slug === 'it-request-for-quotation-pricing-schedule' && (
                <p>
                  If the buyer has yet to confirm seat counts or optional services, record those
                  assumptions in the{' '}
                  <Link
                    prefetch={false}
                    href={pathFor('rfi-response-workbook-and-clarification-log')}
                  >
                    RFI clarification log
                  </Link>{' '}
                  before finalizing the quote. Use the{' '}
                  <Link
                    prefetch={false}
                    href={pathFor('enterprise-it-and-cloud-rfp-response-template')}
                  >
                    Word RFP response template
                  </Link>{' '}
                  to explain which services the quoted price covers.
                </p>
              )}
              {item.slug === 'enterprise-it-and-cloud-rfp-response-template' && (
                <p>
                  Submitting the Cascade bid? Attach the{' '}
                  <Link prefetch={false} href={pathFor('rfp-cover-letter-template')}>
                    matching cover letter
                  </Link>{' '}
                  if the buyer asks for one.
                </p>
              )}
              <LibraryConnection resource={item.slug} />
              {item.slug === 'rfp-bid-no-bid' && item.file && (
                <FederalRfpScreen item={item} download={item.file} />
              )}
            </Section>
            {item.edition && item.skill && (
              <Section id="fl-skill" title="Run the skill locally">
                <p>
                  Unzip the files, open <code>START.md</code> and follow the instructions for{' '}
                  <code>{item.skill.entry}</code>
                  {item.skill.tools?.some((tool) => tool.includes('Python'))
                    ? ' in a terminal. The sample runs offline.'
                    : ' with networking and external tools off.'}
                </p>
                <p>{item.skill.instructions}</p>
                <p>{item.skill.limit}</p>
                <SkillDownloads item={item} />
              </Section>
            )}
            {!item.edition && item.skill?.skillMd && (
              <Section id="fl-skill" title={'Run ' + item.topic + ' in your AI tool'}>
                <div className="fl-tools">
                  <div>
                    <h3>Claude and Claude Code</h3>
                    <p>
                      Read SKILL.md and the worked examples after unzipping the download. Import the
                      extracted folder into Claude or Claude Code.
                    </p>
                  </div>
                  <div>
                    <h3>ChatGPT, Gemini or Codex</h3>
                    <p>
                      Copy the SKILL.md text into ChatGPT, Gemini, or Codex. Add sanitized deal
                      notes that omit confidential client data.
                    </p>
                  </div>
                </div>
                <p className="fl-skill-note">
                  Copying SKILL.md alone leaves behind bundled examples, references, and any
                  included scripts. Use the full ZIP to access all supporting files, and look inside
                  examples/ for worked files.
                </p>
                <div className="fl-skill-actions">
                  <CopySkill item={ev(item)} href={assetFor(item.skill.skillMd)} />
                  {item.skill.outputs.map((o) => (
                    <ResourceAction
                      key={o.href}
                      className="fl-btn fl-btn-ghost"
                      item={{ ...ev(item), format: o.format }}
                      action="download"
                      placement="example"
                      href={assetFor(o.href)}
                    >
                      <FormatMark format={o.format} size={16} /> {o.label} ({o.format}
                      {o.href.endsWith('.zip') ? ', ZIP' : ''}) <IconDownload />
                    </ResourceAction>
                  ))}
                </div>
                <div className="fl-file-tree">
                  <p className="fl-folder-name">{item.slug}/</p>
                  <ul>
                    {item.skill.files.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                </div>
              </Section>
            )}
            {item.skillFolder && (
              <Section id="fl-skill" title="Reusable workflow (ZIP)">
                <p>
                  The same extraction as a reusable skill: instructions, field definitions and a
                  worked CSV, so it runs the same way on the next bid.
                </p>
                <div className="fl-file-tree">
                  <p className="fl-folder-name">{item.skillFolder.name}/</p>
                  <SkillFiles
                    item={item}
                    entries={item.skillFolder.entries}
                    folder={item.skillFolder.name}
                  />
                </div>
                <div className="fl-skill-actions">
                  <CopySkill item={ev(item)} href={assetFor(item.skillFolder.name + '/SKILL.md')} />
                  <ResourceAction
                    item={ev(item)}
                    action="download"
                    placement="workflow"
                    href={assetFor(item.skillFolder.name + '.zip')}
                  >
                    Download workflow (.zip) <IconDownload />
                  </ResourceAction>
                </div>
              </Section>
            )}
            <Section
              id="fl-limits"
              title={item.edition?.limitHeading ?? cap(item.topic) + ' verification limits'}
            >
              <p>{contextText(item, item.limits)}</p>
            </Section>
            {item.faq.length > 0 && (
              <Section id="fl-faq" title={cap(item.topic) + ' FAQ'}>
                <div className="fl-faq">
                  {item.faq.map((f) => (
                    <details key={f.q}>
                      <summary>{f.q}</summary>
                      <p>{contextText(item, f.a)}</p>
                    </details>
                  ))}
                </div>
              </Section>
            )}
            {item.source && (
              <p className="fl-licence" id="fl-source">
                {item.edition && (
                  <>
                    Updated{' '}
                    <time dateTime={updated}>
                      {new Date(updated).toLocaleDateString('en-GB', {
                        timeZone: 'UTC',
                        dateStyle: 'medium',
                      })}
                    </time>
                    .{' '}
                  </>
                )}
                Source: {item.edition && item.source.by.replace(/[. ]+$/, '') + '. '}
                {item.source.url ? (
                  <span className="fl-reference">
                    <a href={item.source.url} rel="noopener noreferrer">
                      {item.source.label.trimEnd().replace(/\.+$/, '')}
                    </a>
                    .
                  </span>
                ) : (
                  item.source.label.trimEnd().replace(/\.+$/, '') + '.'
                )}{' '}
                {item.edition ? 'Terms' : 'Licence'}:{' '}
                {item.source.license.trimEnd().replace(/\.+$/, '')}.{' '}
                {item.edition && item.source.note
                  ? item.source.note.split(/(https:\/\/[^\s]+)/g).map((part, i) =>
                      part.startsWith('https://') ? (
                        <a key={i} href={part} rel="noopener noreferrer">
                          {sourceLinkLabel(part)}
                        </a>
                      ) : (
                        part
                      ),
                    )
                  : item.source.note ||
                    (item.kind === 'guide'
                      ? 'Shared unmodified.'
                      : item.kind === 'skill'
                        ? 'Packaged with a worked example by Noumi.'
                        : "The download includes the publisher's attribution.")}{' '}
                <span className="fl-notices">
                  <span aria-hidden="true">· </span>
                  <Link prefetch={false} href={'/open-source-notices#' + item.stage}>
                    Open source notices
                  </Link>
                </span>
              </p>
            )}
          </article>

          <section className="fl-next" aria-labelledby="fl-next">
            <h2 id="fl-next" className="fl-sr">
              Next step
            </h2>
            <Link
              href={pathFor(next.slug)}
              className="fl-next-card"
              style={tint(next)}
              data-analytics-event="official_cta_clicked"
              data-analytics-action="open_related_resource"
              data-analytics-cta-id="free_resource_next_step"
              data-analytics-placement="next_step"
              data-analytics-target-path={pathFor(next.slug)}
            >
              <div className="fl-next-copy">
                <span className="fl-next-label">Next step</span>
                <strong>{item.next[0].replace(/’\s*s\b/g, "'s")}</strong>
                <span className="fl-next-title">
                  {next.title} <IconArrow />
                </span>
              </div>
              <div className="fl-next-cover">
                <Cover item={coverFor(next)} slot="next" />
              </div>
            </Link>
          </section>

          {related.length > 0 && (
            <section className="fl-related" aria-labelledby="fl-related">
              <header className="fl-group-head">
                <h2 id="fl-related">
                  {related.every((r) => r.stage === item.stage)
                    ? 'More in ' + scenario.label
                    : 'Related resources'}
                </h2>
                <Link prefetch={false} className="fl-more" href={scenarioPath(scenario.slug)}>
                  All {scenario.label} resources <IconArrow />
                </Link>
              </header>
              <div className="fl-grid">
                {related.map((r) => (
                  <Card key={r.slug} item={cardFor(r)} />
                ))}
              </div>
            </section>
          )}
          <CollectionCard />
        </div>
      </main>
    </DownloadFeedback>
  )
}
