import Link from 'next/link'
import { LibraryConnection } from '../LibraryConnection'
import { resourceIndex } from '@/lib/site/free-library-search'
import type { CSSProperties, ReactNode } from 'react'
import {
  activeScenarios,
  assetFor,
  bySlug,
  collection,
  credit,
  detailSchema,
  fileExt,
  kindLabels,
  listingSchema,
  pathFor,
  resources,
  root,
  scenarioFor,
  scenarioPath,
  scenarioResources,
  scenarioSchema,
  scenarios,
  subOf,
  type Collection,
  type LibraryQuery,
  type Resource,
  type Scenario,
  type SkillEntry,
} from '@/lib/site/free-library'
import {
  Card,
  type CardData,
  Cover,
  DetailActions,
  FormatMark,
  CopySkill,
  FilterResources,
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

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)
const ev = (item: Resource) => ({ slug: item.slug, stage: item.stage, format: item.format })
const tint = (item: Resource) => ({ '--tint': scenarioFor(item).tint }) as CSSProperties

function Schema({ value }: { value: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(value).replace(/</g, '\\u003c') }} />
}

// Only these fields cross the client boundary. Keep the long-form copy, FAQ,
// source records and original skill instructions on the server.
function coverFor(item: Resource) {
  const { format, cover, coverAlt, coverOrient, body } = item
  return { format, cover, coverAlt, coverOrient, body: item.kind === 'prompt' ? body : '', tint: scenarioFor(item).tint }
}

function cardFor(item: Resource): CardData {
  return {
    ...ev(item), ...coverFor(item),
    title: item.title,
    author: credit(item),
    download: item.kind === 'prompt' ? null : item.skill?.zip || item.file,
    downloadLabel: item.skill ? 'Download skill (.zip)' : 'Download ' + fileExt(item),
    shareSource: item.shareParam ?? item.companion?.shareParam,
  }
}

function Crumbs({ trail }: { trail: { name: string; href?: string }[] }) {
  return (
    <nav className="fl-crumb" aria-label="Breadcrumb">
      {trail.map((step, i) => (
        <span key={step.name}>
          {i > 0 && <span aria-hidden="true" className="fl-crumb-sep">/</span>}
          {step.href ? <Link href={step.href}>{step.name}</Link> : <span aria-current="page">{step.name}</span>}
        </span>
      ))}
    </nav>
  )
}

function CoverWaterfall({ items }: { items: Resource[] }) {
  const columns = [items.filter((_, i) => i % 2 === 0), items.filter((_, i) => i % 2 === 1)]
  return (
    <div className="fl-waterfall" aria-hidden="true">
      {columns.map((column, c) => (
        <div className={'fl-wf-col fl-wf-col-' + c} key={c}>
          <div className="fl-wf-track">
            {[...column, ...column].map((item, i) => (
              <div className="fl-wf-item" key={item.slug + i}><Cover item={coverFor(item)} small animated priority={i === (c ? column.length : 0)} /></div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

function CollectionCard({ stage }: { stage?: string }) {
  return (
    <section className="fl-collection" aria-labelledby="fl-collection">
      <div className="fl-collection-copy">
        <h2 id="fl-collection">Inspect a finished deliverable before you draft your own</h2>
        <p>
          {stage === 'all' ? (
            <>Follow one buyer requirement from the <Link href="/use-cases-library/rfp-compliance-matrix">RFP compliance matrix example</Link> to the <Link href="/use-cases-library/solution-proposal">Technical Proposal example</Link>. See how the team documents a product gap.</>
          ) : stage === 'rfp-security-compliance' ? (
            <>See how the <Link href="/use-cases-library/rfp-compliance-matrix">RFP compliance matrix example</Link> separates buyer questions from contract terms. Use the <Link href="/resources/rfp-compliance-matrix-template">Excel matrix</Link> and <Link href="/resources/rfi-response-workbook-and-clarification-log">clarification log</Link>.</>
          ) : stage === 'proposal-sow-handoff' ? (
            <>Review the <Link href="/use-cases-library/solution-proposal">Technical Proposal example</Link>, define <Link href="/resources/deliverable-expectations-and-acceptance-criteria">acceptance criteria</Link> in the SOW and carry approved commitments into the <Link href="/resources/presales-implementation-handoff">delivery handoff</Link>.</>
          ) : 'Worked examples show the structure, assumptions, and detail level a live deal needs. Browse presales use cases and ten stages to match your current task.'}
        </p>
        <Link className="fl-btn fl-btn-light" href="/use-cases-library">View presales use cases across deal stages <IconArrow /></Link>
      </div>
      <nav aria-label="Free Library by stage">
        <h3>Browse by stage</h3>
        <ul>
          {activeScenarios().map((entry) => (
            <li key={entry.slug}><Link href={scenarioPath(entry.slug)}>{entry.label}<IconChevron /></Link></li>
          ))}
        </ul>
      </nav>
    </section>
  )
}

const order = (items: Resource[]) => {
  const stageOrder = scenarios.map((s) => s.slug)
  // Stable sort preserves the original order within each stage.
  return [...items].sort((a, b) => stageOrder.indexOf(a.stage) - stageOrder.indexOf(b.stage))
}
const typeOptions = [{ key: 'template', label: 'Templates' }, { key: 'skill', label: 'AI skills' }]
const typeKey = (item: Resource) => (item.kind === 'guide' || item.kind === 'template' ? 'template' : 'skill')
const haystack = (item: Resource) =>
  resourceIndex([
    item.title, item.metaTitle, item.slug, item.description, item.topic, item.howTitle, 'example',
    scenarioFor(item).label, subOf(item.sub)?.name, kindLabels[item.kind], credit(item),
    fileExt(item), fileFormat(item.format).name, item.previewFormat, item.searchTerms, ...item.inputs,
  ])


/* One browse model everywhere: stage = a page (crawlable link), format and search = in-page filters. */
function previewStack(items: Resource[]) {
  const chosen = items.filter((r) => r.stageHero).sort((a, b) => a.stageHero! - b.stageHero!)
  if (chosen.length === 3) return chosen
  const sorted = [...items].sort((a, b) => (a.hero || 99) - (b.hero || 99))
  const selected: Resource[] = []
  for (const item of sorted) {
    if (!selected.some((r) => r.sub === item.sub || r.previewFormat === item.previewFormat)) selected.push(item)
    if (selected.length === 3) break
  }
  return [...selected, ...sorted.filter((item) => !selected.includes(item))].slice(0, 3)
}

function StageCard({ scenario }: { scenario: Scenario }) {
  const items = order(scenarioResources(scenario.slug))
  const stack = previewStack(items)
  const subs = scenario.subs.filter((x) => items.some((i) => i.sub === x.code))
  return (
    <article className="fl-stage-card" style={{ '--tint': scenario.tint } as CSSProperties}>
      <Link href={scenarioPath(scenario.slug)} className="fl-stage-card-media" tabIndex={-1} aria-hidden="true">
        {stack.map((item, i) => <div className={'fl-mini fl-mini-' + i} key={item.slug}><Cover item={coverFor(item)} small /></div>)}
      </Link>
      <div className="fl-stage-card-body">
        <h3><Link href={scenarioPath(scenario.slug)}>{scenario.label}</Link></h3>
        <p>{items.length} {items.length === 1 ? 'resource' : 'resources'}</p>
        <ul>{subs.map((x) => <li key={x.code}><Link href={scenarioPath(scenario.slug) + '#' + x.code.replace('.', '-')}>{x.name}</Link></li>)}</ul>
      </div>
    </article>
  )
}

/* One browse model everywhere: stage = a page (crawlable link), type = page or filter, search = in place.
   Home shows a curated start, stage entry cards, then one paged grid; stage pages list every resource by sub-topic. */
function Library({ items, current, stage, preset = '', allHref = root }: { items: Resource[]; current: string; stage?: Scenario; preset?: string; allHref?: string }) {
  const all = order(items)
  const stages = [
    { key: '', label: 'All', href: allHref, current: current === root },
    ...activeScenarios().map((sc) => ({ key: sc.slug, label: sc.name, href: scenarioPath(sc.slug), current: current === sc.slug })),
  ]
  const formats = typeOptions
    .map((t) => ({ key: t.key, label: t.label, count: all.filter((i) => typeKey(i) === t.key).length }))
    .filter((t) => t.count > 0)
  const sections = stage
    ? stage.subs.filter((x) => all.some((i) => i.sub === x.code)).map((x) => ({ key: x.code, title: x.name, text: x.text }))
    : []
  const featured = all.filter((i) => i.featured).sort((a, b) => a.featured - b.featured)
  const intro = stage ? null : (
    <>
      {featured.length > 0 && !preset && (
        <section className="fl-group" aria-labelledby="fl-start">
          <header className="fl-group-head"><div><h2 id="fl-start">Start here</h2><p>Start from six examples covering discovery, an RFP matrix, or a TCO workbook.</p></div></header>
          <div className="fl-grid">{featured.map((item) => <Card key={item.slug} item={cardFor(item)} />)}</div>
        </section>
      )}
      <section className="fl-group" aria-labelledby="fl-stages">
        <header className="fl-group-head"><div><h2 id="fl-stages">Browse by stage</h2><p>Filter resources across 10 deal stages and 40 specific presales tasks.</p></div></header>
        <div className="fl-stage-cards">{activeScenarios().map((sc) => <StageCard key={sc.slug} scenario={sc} />)}</div>
      </section>
    </>
  )
  return (
    <FilterResources stages={stages} formats={formats} sections={sections} preset={preset} intro={intro}
      allTitle={preset === 'template' ? 'All templates' : preset === 'skill' ? 'All AI skills' : 'All resources'}
      typeLinks={{ '': root, template: collection.templates.path, skill: collection['ai-skills'].path }}
      all={stage ? resources.map((r) => ({ stage: r.stage, type: typeKey(r), haystack: haystack(r) })) : undefined}
      placeholder={stage ? 'Search in ' + stage.label : 'Search templates, AI skills and guides'}>
      {all.map((item, i) => ({
        slug: item.slug, stage: item.stage, type: typeKey(item), section: item.sub, haystack: haystack(item),
        card: cardFor(item), priority: !!stage && i < 3,
      }))}
    </FilterResources>
  )
}

function LibraryTrial() {
  return (
    <a className="fl-btn fl-btn-primary fl-library-trial" href={OFFICIAL_PRODUCT_AUTH_URL}
      data-analytics-event="official_cta_clicked" data-analytics-placement="hero"
      data-analytics-cta-id="free_library_hero_try_free" data-analytics-target-path="/auth">
      Try Noumi Free <IconArrow size={18} />
    </a>
  )
}

export function FreeLibraryPage({ kind, params }: { kind: Collection; params: LibraryQuery }) {
  const page = collection[kind]
  const preset = kind === 'templates' ? 'template' : kind === 'ai-skills' ? 'skill' : ''
  const rank = (r: Resource) => kind === 'all' ? r.hero : r.typeHero || 0
  const wall = resources.filter((r) => rank(r) && r.cover && page.kinds.includes(r.kind)).sort((a, b) => rank(a) - rank(b))
  return (
    <main className="fl-page fl-catalogue" data-free-library={kind}>
      <Schema value={listingSchema(kind, params)} />
      <header className="fl-hero">
        <div className="fl-aura" aria-hidden="true" />
        <div className="fl-shell fl-hero-grid">
          <div className="fl-hero-copy">
            {kind !== 'all' ? <Crumbs trail={[{ name: 'Free Library', href: root }, { name: page.nav }]} /> : <div className="fl-crumb fl-crumb-space" aria-hidden="true" />}
            <h1>{page.title}</h1>
            <p className="fl-lead">{page.description}</p>
            <LibraryTrial />
          </div>
          <CoverWaterfall items={wall} />
        </div>
      </header>
      <div className="fl-shell">
        <Library items={resources} current={root} preset={preset} allHref={page.path} />
        <section className="fl-kinds" aria-labelledby="fl-kinds">
          <h2 id="fl-kinds">Three ways to reuse a resource</h2>
          <dl>
            <div><dt><Link href={collection.templates.path}>Editable templates</Link></dt><dd>{kind === 'all' ? 'Customize an Excel, Word, PowerPoint or diagram template by replacing the sample data with your own.' : 'Open an editable Excel, Word, PowerPoint, or diagram template and replace sample data with your deal inputs.'}</dd></div>
            <div><dt><Link href={collection['ai-skills'].path}>AI skills</Link></dt><dd>{kind === 'all' ? 'Use an AI skill in Claude with the supplied ZIP, or copy its instructions into ChatGPT, Gemini or Codex.' : 'Get a ZIP with SKILL.md and worked examples for Claude, or copy instructions into ChatGPT, Gemini, or Codex.'}</dd></div>
            <div><dt><Link href={pathFor('nist-ai-600-1-generative-ai-profile')}>Reference guides</Link></dt><dd>{kind === 'all' ? 'Use the NIST Generative AI Profile to review AI risks and the Microsoft Entra guide to check provisioning.' : 'Consult original NIST Generative AI Profile and Microsoft Entra provisioning guides during technical reviews.'}</dd></div>
          </dl>
        </section>
        <CollectionCard stage={kind} />
      </div>
    </main>
  )
}

export function FreeScenarioPage({ scenario }: { scenario: Scenario }) {
  const items = order(scenarioResources(scenario.slug))
  const stack = previewStack(items)
  return (
    <main className="fl-page fl-catalogue fl-scenario" data-free-library="scenario" data-scenario={scenario.slug} style={{ '--tint': scenario.tint } as CSSProperties}>
      <Schema value={scenarioSchema(scenario, items)} />
      <header className="fl-hero fl-hero-stage">
        <div className="fl-aura" aria-hidden="true" />
        <div className={'fl-shell fl-stage-hero-grid' + (stack.length ? '' : ' fl-stage-hero-solo')}>
          <div>
            <Crumbs trail={[{ name: 'Free Library', href: root }, { name: scenario.label }]} />
            <h1>{scenario.title}</h1>
            <p className="fl-lead">{scenario.lead}</p>
            <LibraryTrial />
          </div>
          {stack.length > 0 && (
            <div className="fl-stack" aria-hidden="true" data-count={stack.length}>
              {stack.map((item, i) => <div className={'fl-stack-item fl-stack-' + i} key={item.slug}><Cover item={coverFor(item)} priority /></div>)}
            </div>
          )}
        </div>
      </header>
      <div className="fl-shell">
        <Library items={items} current={scenario.slug} stage={scenario} />
        <section className="fl-steps" aria-labelledby="fl-steps">
          <h2 id="fl-steps">How this stage works</h2>
          <ol>{scenario.steps.map((step) => <li key={step.heading}><h3>{step.heading}</h3><p>{step.text}</p></li>)}</ol>
        </section>
        <CollectionCard stage={scenario.slug} />
      </div>
    </main>
  )
}

function SkillFiles({ entries, folder, item }: { entries: SkillEntry[]; folder: string; item: Resource }) {
  return (
    <ul>
      {entries.map((entry) => (
        <li key={entry.name}>
          {entry.type === 'folder' ? (
            <details open><summary>{entry.name}/</summary><SkillFiles item={item} entries={entry.entries} folder={folder + '/' + entry.name} /></details>
          ) : (
            <>
              {entry.download ? (
                <ResourceAction item={ev(item)} action="download" placement="file" className="" href={assetFor(folder + '/' + entry.name)}>
                  {entry.name}
                </ResourceAction>
              ) : <a href={assetFor(folder + '/' + entry.name)}>{entry.name}</a>}
              <span>{entry.summary}</span>
            </>
          )}
        </li>
      ))}
    </ul>
  )
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return <section className="fl-sec" aria-labelledby={id}><h2 id={id}>{title}</h2>{children}</section>
}

export function FreeResourcePage({ item }: { item: Resource }) {
  const scenario = scenarioFor(item)
  const next = bySlug(item.next[1])!
  const related = item.related.map(bySlug).filter((r): r is Resource => !!r && r.slug !== next.slug).slice(0, 3)
  return (
    <main className="fl-page fl-detail" data-free-library="detail" data-resource-slug={item.slug} data-scenario={item.stage} style={tint(item)}>
      <Schema value={detailSchema(item)} />
      <ResourceViewed item={ev(item)} />
      <header className="fl-hero fl-detail-hero">
        <div className="fl-aura" aria-hidden="true" />
        <div className="fl-shell fl-crumb-row">
          <Crumbs trail={[{ name: 'Free Library', href: root }, { name: scenario.label, href: scenarioPath(scenario.slug) }, { name: item.title }]} />
        </div>
        <div className="fl-shell fl-detail-head">
          <h1>{item.title}</h1>
          <p className="fl-lead">{item.description}</p>
          <DetailActions
            item={cardFor(item)}
            kind={item.kind}
            isThirdPartySkill={Boolean(item.source && item.kind === 'skill')}
            companion={item.companion}
          />
          <dl className="fl-facts">
            <div><dt>Format</dt><dd><FormatMark format={item.format} size={16} />{item.companion ? (item.companion.format === item.format ? `${fileFormat(item.format).label} (blank + example)` : `${fileFormat(item.format).label} + ${item.companion.author} ${item.companion.format}`) : item.kind === 'skill' ? 'AI skill (.zip)' : item.kind === 'prompt' ? 'Copy-ready prompt' : fileFormat(item.format).name}</dd></div>
            <div><dt>{item.source ? 'Source' : 'Made by'}</dt><dd>{item.source ? item.source.by : 'Noumi'}</dd></div>
            <div><dt>Licence</dt><dd>{item.source ? item.source.license : 'Free to use and adapt'}</dd></div>
            <div><dt>Price</dt><dd>Free, no sign-up</dd></div>
          </dl>
        </div>
      </header>

      <div className="fl-shell fl-detail-body">
        <figure className="fl-proof">
          {item.kind === 'prompt' ? (
            <div className="fl-proof-prompt" id="fl-prompt">
              <pre tabIndex={0} aria-label="Copy-ready prompt text">{item.body}</pre>
            </div>
          ) : (
            <Gallery item={{ slug: item.slug, stage: item.stage, format: item.format }}
              pages={item.pages.map(assetFor)} alts={item.pageAlts} sizes={item.pageSizes} files={item.pageFiles} labels={item.pageLabels}
              chrome={{ file: item.previewFile, format: item.previewFormat, orient: item.coverOrient, sheets: item.sheets, activeSheet: item.previewSheet }} />
          )}
          <figcaption><strong>{item.companion ? 'Included files: ' : item.kind === 'skill' ? 'Real output: ' : item.kind === 'guide' ? 'Preview: ' : 'Worked example: '}</strong>{item.example}</figcaption>
        </figure>

        <article className="fl-article">
          <Section id="fl-what" title={cap(item.topic) + (item.kind === 'skill' ? ': what this AI skill does' : item.kind === 'prompt' ? ': when to use this prompt' : item.kind === 'guide' ? ': what the guide covers' : ': what it is and when to use it')}>
            <p>
              {item.intro}
              {item.slug === 'enterprise-it-and-cloud-rfp-response-template' && <> Use the <Link href="/resources/rfp-compliance-matrix-template">Excel compliance matrix</Link> to check coverage and the <Link href="/resources/rfi-response-workbook-and-clarification-log">clarification log</Link> to track open questions. See how the <Link href="/use-cases-library/solution-proposal">Technical Proposal example</Link> discloses an exception.</>}
              {item.slug === 'rfi-response-workbook-and-clarification-log' && <> See how a gap in the <Link href="/use-cases-library/rfp-compliance-matrix">RFP compliance matrix example</Link> leads to a buyer question. Record the reply in the <Link href="/resources/rfp-compliance-matrix-template">Excel matrix</Link> and update the <Link href="/resources/enterprise-it-and-cloud-rfp-response-template">Word response</Link>.</>}
              {item.slug === 'customer-reference-and-past-performance-brief' && <> Use the <Link href="/use-cases-library/solution-proposal">Technical Proposal example</Link> to identify the scope, compare <Link href="/resources/deliverable-expectations-and-acceptance-criteria">acceptance criteria</Link> and include approved references in the <Link href="/resources/enterprise-it-and-cloud-rfp-response-template">Word response</Link>.</>}
              {item.slug === 'rfp-compliance-matrix-template' && <> Learn <a href="https://noumi.ai/blog/how-to-use-ai-for-rfps">how to use AI for RFP responses</a> and track unanswered questions in the <Link href="/resources/rfi-response-workbook-and-clarification-log">clarification log</Link>.</>}
            </p>
            {item.kind === 'template' && item.body && !item.inside.length && <p>{item.body}</p>}
          </Section>
          {item.companion && (
            <Section id="fl-worked-example" title={item.companion.sectionTitle}>
              <p>{item.companion.summary}</p>
              <p className="fl-example-scenario">{item.companion.scenario}</p>
              <div className="fl-example-list">
                {item.companion.items.map((entry) => {
                  const statusTone = /fulfilled|agreed|verified|approved|mitigated|accepted|complete/i.test(entry.status)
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
                  return (
                    <article className="fl-example-card" key={entry.row}>
                      <header className="fl-example-head">
                        <span className="fl-example-area">{entry.row} · {entry.area}</span>
                        <span className="fl-example-pills">
                          <span className={'fl-pill fl-pill-' + sevTone}>{leftLabel}: {entry.severity}</span>
                          <span className={'fl-pill fl-pill-' + statusTone}>{rightLabel}: {entry.status}</span>
                        </span>
                      </header>
                      <h3 className="fl-example-check">{entry.check}</h3>
                      <dl className="fl-example-fields">
                        <div><dt>{fLabels?.entry ?? 'Comment'}</dt><dd>{entry.entry}</dd></div>
                        <div><dt>{fLabels?.evidence ?? 'Evidence'}</dt><dd>{entry.evidence}</dd></div>
                        <div><dt>{fLabels?.owner ?? 'Owner & next step'}</dt><dd><strong>{entry.owner}</strong> — {entry.nextStep}</dd></div>
                        {entry.blockerCriteria && entry.blockerCriteria.length > 0 && (
                          <div>
                            <dt>{fLabels?.criteria ?? 'Evidence to pass'}</dt>
                            <dd>
                              <ul className="fl-example-criteria">
                                {entry.blockerCriteria.map((criterion) => <li key={criterion}>{criterion}</li>)}
                              </ul>
                            </dd>
                          </div>
                        )}
                      </dl>
                    </article>
                  )
                })}
              </div>
              <div className="fl-skill-actions">
                <ResourceAction
                  item={{ ...ev(item), format: item.companion.format }}
                  action="download"
                  placement="worked_example"
                  className="fl-btn fl-btn-secondary"
                  href={assetFor(item.companion.file)}
                >
                  Download {item.companion.label} <IconDownload />
                </ResourceAction>
                <ShareResource
                  item={ev(item)}
                  targetPath={pathFor(item.slug)}
                  shareSource={item.companion.shareParam}
                  placement="worked_example"
                  label="Copy link with example"
                />
              </div>
              <aside className="library-connection fl-companion-bridge">
                <span>{item.companion.bridgePrompt ?? 'Preparing a review from customer architecture docs?'}</span>
                <a
                  href={OFFICIAL_PRODUCT_AUTH_URL}
                  data-analytics-cta-id="free_resource_worked_example_try_noumi"
                  data-analytics-placement="worked_example"
                >
                  <span>{item.companion.bridgeCta ?? 'Pre-fill readiness checklists in Noumi'}</span>
                  <IconArrow size={15} />
                </a>
              </aside>
            </Section>
          )}
          {item.inside.length > 0 && (
            <Section id="fl-inside" title={cap(item.topic) + (item.kind === 'skill' ? ' files' : ' contents')}>
              <ul className="fl-inside">{item.inside.map((x) => <li key={x}>{x}</li>)}</ul>
            </Section>
          )}
          <Section id="fl-how" title={item.howTitle || 'How to use ' + item.topic}>
            <ol className="fl-numbered">{item.steps.map((s) => <li key={s}>{s}</li>)}</ol>
            <h3>What to bring</h3>
            <ul className="fl-bring">{item.inputs.map((x) => <li key={x}>{x}</li>)}</ul>
            <LibraryConnection resource={item.slug} />
          </Section>
          {item.skill && (
            <Section id="fl-skill" title={'Run ' + item.topic + ' in your AI tool'}>
              <div className="fl-tools">
                <div><h3>Claude and Claude Code</h3><p>Read SKILL.md and the worked examples after unzipping the download. Import the extracted folder into Claude or Claude Code.</p></div>
                <div><h3>ChatGPT, Gemini or Codex</h3><p>Copy the SKILL.md text into ChatGPT, Gemini, or Codex. Add sanitized deal notes that omit confidential client data.</p></div>
              </div>
              <p className="fl-skill-note">Copying SKILL.md alone leaves behind bundled examples, references, and any included scripts. Use the full ZIP to access all supporting files, and look inside examples/ for worked files.</p>
              <div className="fl-skill-actions">
                <CopySkill item={ev(item)} href={assetFor(item.skill.skillMd)} />
                {item.skill.outputs.map((o) => (
                  <ResourceAction key={o.href} className="fl-btn fl-btn-ghost" item={{ ...ev(item), format: o.format }}
                    action="download" placement="example" href={assetFor(o.href)}>
                    <FormatMark format={o.format} size={16} /> {o.label} ({o.format}{o.href.endsWith('.zip') ? ', ZIP' : ''}) <IconDownload />
                  </ResourceAction>
                ))}
              </div>
              <div className="fl-file-tree">
                <p className="fl-folder-name">{item.slug}/</p>
                <ul>{item.skill.files.map((f) => <li key={f}>{f}</li>)}</ul>
              </div>
            </Section>
          )}
          {item.skillFolder && (
            <Section id="fl-skill" title="Reusable workflow (ZIP)">
              <p>The same extraction as a reusable skill: instructions, field definitions and a worked CSV, so it runs the same way on the next bid.</p>
              <div className="fl-file-tree"><p className="fl-folder-name">{item.skillFolder.name}/</p><SkillFiles item={item} entries={item.skillFolder.entries} folder={item.skillFolder.name} /></div>
              <div className="fl-skill-actions">
                <CopySkill item={ev(item)} href={assetFor(item.skillFolder.name + '/SKILL.md')} />
                <ResourceAction item={ev(item)} action="download" placement="workflow" href={assetFor(item.skillFolder.name + '.zip')}>Download workflow (.zip) <IconDownload /></ResourceAction>
              </div>
            </Section>
          )}
          <Section id="fl-limits" title={cap(item.topic) + ' verification limits'}>
            <p>{item.limits}</p>
          </Section>
          {item.faq.length > 0 && (
            <Section id="fl-faq" title={cap(item.topic) + ' FAQ'}>
              <div className="fl-faq">
                {item.faq.map((f) => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}
              </div>
            </Section>
          )}
          {item.source && (
            <p className="fl-licence">Source: {item.source.label}. Licence: {item.source.license}.{' '}
              {item.source.note || (item.kind === 'guide' ? 'Shared unmodified.' : item.kind === 'skill' ? 'Packaged with a worked example by Noumi.' : "The download includes the publisher's attribution.")}{' '}
              <Link href={'/open-source-notices#' + item.stage}>Open source notices</Link></p>
          )}
        </article>

        <section className="fl-next" aria-labelledby="fl-next">
          <h2 id="fl-next" className="fl-sr">Next step</h2>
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
              <strong>{item.next[0]}</strong>
              <span className="fl-next-title">{next.title} <IconArrow /></span>
            </div>
            <div className="fl-next-cover"><Cover item={coverFor(next)} small /></div>
          </Link>
        </section>

        {related.length > 0 && (
          <section className="fl-related" aria-labelledby="fl-related">
            <header className="fl-group-head">
              <h2 id="fl-related">More in {scenario.label}</h2>
              <Link className="fl-more" href={scenarioPath(scenario.slug)}>All {scenario.label} resources <IconArrow /></Link>
            </header>
            <div className="fl-grid">{related.map((r) => <Card key={r.slug} item={cardFor(r)} />)}</div>
          </section>
        )}
        <CollectionCard />
      </div>
    </main>
  )
}
