import { PluginLink as Link } from './PluginLink'
import { libraryPath } from '@/lib/site/usecase-library-routes'
import type { ReactNode } from 'react'

import {
  buildPluginAppUrl,
  getAllPlugins,
  getCategoryBySlug,
  getPackageSeo,
  getPluginDetailPath,
  getRelatedPlugins,
  getSkillSeo,
  PLUGIN_SCENARIO_MAP,
  PLUGINS_PATH,
  type PluginRecord,
} from '@/lib/site/plugins-catalog'

import { ProofPreview, ExamplePrompts } from './PluginDetailControls'
import { CanvaBrief } from './CanvaBrief'
import { DriveReview } from './DriveReview'
import { ConnectorScenarioStage } from './ConnectorScenarioStage'
import { ArrowRightIcon, ChevronLeftIcon, ChevronRightIcon, PluginBrandLogo } from './PluginIcons'
import { DeliverableCard, ToolCard } from './PluginCards'
import './plugins.css'

import { ConnectedWork } from './ConnectedWork'
import type { ExampleTask } from './exampleLibrary'
import { reviewNotes } from './reviewNotes'
import { walkthroughs } from './guidedPlugins'

export function PluginDetailView({
  item,
  examples,
  relatedResources,
}: {
  item: PluginRecord
  examples?: ExampleTask[]
  relatedResources: ReactNode
}) {
  const hasSemver = /^\d+\.\d+\.\d+/.test(item.version)

  const cat = getCategoryBySlug(item.category)!
  const categoryLabel = cat.id === 'mcp' ? 'MCP' : cat.tabLabel.toLowerCase()
  const allItems = getAllPlugins()
  const walkthrough = walkthroughs[item.slug]
  const related = getRelatedPlugins(item, 3)
  const hasCover = Boolean(item.cover && item.detailImg)
  const skillSeo = item.category === 'skills' ? getSkillSeo(item.slug) : undefined
  const pkgSeo = item.category === 'packages' ? getPackageSeo(item.slug) : undefined
  const landingPage = getPluginDetailPath(item)
  const primaryHref = buildPluginAppUrl({
    category: item.category,
    slug: item.slug,
    placement: `detail_${item.slug}_primary`,
    landingPage,
  })
  const bottomHref = buildPluginAppUrl({
    category: item.category,
    slug: item.slug,
    placement: `detail_${item.slug}_bottom`,
    landingPage,
  })
  const primaryTargetPath = new URL(primaryHref).pathname + new URL(primaryHref).search
  const bottomTargetPath = new URL(bottomHref).pathname + new URL(bottomHref).search

  const suggestedTools = walkthrough?.mcp ?? item.connectors
  const worksWithTools = suggestedTools?.length
    ? suggestedTools
        .map((nm) => allItems.find((x) => x.name === nm))
        .filter((x): x is PluginRecord => Boolean(x))
    : item.category === 'skills'
      ? allItems
          .filter(
            (x) =>
              (x.category === 'connectors' || x.category === 'mcp') &&
              x.scenarios.some((s) => item.scenarios.includes(s)),
          )
          .slice(0, 6)
      : []

  const pairedSkills = walkthrough
    ? allItems.filter((x) => x.category === 'skills' && walkthrough.skills.includes(x.slug))
    : item.category === 'connectors' || item.category === 'mcp'
      ? allItems
          .filter(
            (x) =>
              x.category === 'skills' &&
              (item.universal || x.scenarios.some((s) => item.scenarios.includes(s))),
          )
          .slice(0, 6)
      : []

  const heading = (
    <div className="pl-d-head">
      {!hasCover && <PluginBrandLogo name={item.name} className="pl-d-brand-ic" />}
      <div>
        <div className="pl-d-title-row">
          <h1>{item.h1 ?? item.name}</h1>
          <span className="pl-d-badge">
            {item.setup ? 'Custom MCP' : cat.singular}
            {item.subType ? ` · ${item.subType}` : ''}
          </span>
        </div>
        <p className="pl-d-lead">{walkthrough?.lead ?? item.summary}</p>
        <div className="pl-d-btns">
          <a
            className="pl-cta"
            href={primaryHref}
            target="_blank"
            rel="noopener noreferrer"
            data-analytics-event="official_cta_clicked"
            data-analytics-cta-id={`plugins_detail_${item.slug}_primary`}
            data-analytics-placement="hero"
            data-analytics-action="try_in_noumi"
            data-analytics-page-type="plugins_detail"
            data-analytics-content-cluster={`plugins_${item.category}`}
            data-analytics-landing-page={landingPage}
            data-analytics-target-path={primaryTargetPath}
          >
            {item.category === 'connectors'
              ? 'Connect in Noumi'
              : item.setup
                ? 'Open MCP settings'
                : 'Use in Noumi'}{' '}
            <ArrowRightIcon />
          </a>
          {!walkthrough && (
            <Link className="pl-btn-soft" href={cat.path}>
              <ChevronLeftIcon /> Back to {categoryLabel}
            </Link>
          )}
        </div>
      </div>
    </div>
  )

  return (
    <main className="pl-page" id="main-content" data-plugins-page>
      <div className="pl-shell pl-detail" data-guided={walkthrough ? item.slug : undefined}>
        <nav className="pl-crumb" aria-label="Breadcrumb">
          <Link href={PLUGINS_PATH}>Plugins</Link>
          <ChevronRightIcon />
          <Link href={cat.path}>{cat.tabLabel}</Link>
          <ChevronRightIcon />
          <span>{item.name}</span>
        </nav>

        {walkthrough && (
          <>
            {heading}
            {examples ? (
              <ConnectedWork key={item.slug} app={item.name} slug={item.slug} tasks={examples} />
            ) : item.slug === 'canva' ? (
              <CanvaBrief />
            ) : item.slug === 'google-drive' ? (
              <DriveReview />
            ) : (
              <ConnectorScenarioStage key={item.slug} slug={item.slug} name={item.name} />
            )}
            <section className="pl-next">
              <div className="pl-group-head">
                <h2>Related connectors</h2>
                <Link className="pl-more-link" href={getCategoryBySlug('connectors')!.path}>
                  View all connectors <ArrowRightIcon />
                </Link>
              </div>
              <div className="pl-next-list">
                {walkthrough.next.map(([slug, task]) => {
                  const tool = allItems.find((x) => x.slug === slug && x.category === 'connectors')
                  if (!tool) return null
                  return (
                    <Link key={slug} href={getPluginDetailPath(tool)}>
                      <PluginBrandLogo name={tool.name} className="pl-next-icon" />
                      <span>
                        <b>{tool.name}</b>
                        {task}
                      </span>
                      <ChevronRightIcon />
                    </Link>
                  )
                })}
              </div>
            </section>
          </>
        )}

        <div className="pl-d-grid">
          <div>
            {!walkthrough && heading}

            {/* Real Full-Res Deliverable Preview Window (Packages & Skills) */}
            {hasCover && item.detailImg && (
              <figure className="pl-proof-figure">
                <div className="pl-proof-stage" style={{ background: item.tint || '#ebe6fb' }}>
                  <ProofPreview
                    key={item.slug}
                    file={item.previewFile || item.name}
                    name={item.name}
                    image={item.detailImg}
                    alt={skillSeo?.previewAlt || pkgSeo?.previewAlt}
                  />
                </div>
                {(skillSeo?.previewCaption || pkgSeo?.previewCaption) && (
                  <figcaption className="pl-proof-cap">
                    {skillSeo?.previewCaption || pkgSeo?.previewCaption}{' '}
                    {item.caseSlug && (
                      <Link href={libraryPath(item.caseSlug)}>
                        View case <ArrowRightIcon />
                      </Link>
                    )}
                    {item.resourceSlug && (
                      <Link href={`/resources/${item.resourceSlug}`}>
                        View resource <ArrowRightIcon />
                      </Link>
                    )}
                  </figcaption>
                )}
              </figure>
            )}

            {/* Illustrated workflow examples and recorded demos */}
            {!walkthrough && !hasCover && (
              <ConnectorScenarioStage slug={item.slug} name={item.name} />
            )}

            {item.setup && (
              <section className="pl-provider-setup" aria-labelledby="provider-setup">
                <h2 id="provider-setup">Connect through Custom MCP</h2>
                <p>{item.setup.requirements}</p>
                <a
                  href={item.setup.guide}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-plugin-action="open_setup_guide"
                >
                  {item.setup.provider} setup guide <ArrowRightIcon />
                </a>
              </section>
            )}

            {/* Pair tools by the sources used in the workflow. */}
            {worksWithTools.length > 0 && (
              <>
                <h2 className="pl-d-h2">
                  {item.category === 'mcp'
                    ? 'Pair with a connector'
                    : item.category === 'connectors' &&
                        worksWithTools.every((tool) => tool.category === 'mcp')
                      ? 'Pair with MCP'
                      : 'Works well with'}
                </h2>
                <div className="pl-pair-row">
                  {worksWithTools.map((tool) => (
                    <Link key={tool.slug} href={getPluginDetailPath(tool)} className="pl-pair-chip">
                      <PluginBrandLogo name={tool.name} />
                      <span>{tool.name}</span>
                    </Link>
                  ))}
                </div>
              </>
            )}

            {/* Copyable example prompts */}
            {!walkthrough && (
              <>
                <h2 className="pl-d-h2">Example prompts</h2>
                <ExamplePrompts key={item.slug} prompts={item.examplePrompts} />
              </>
            )}

            {/* Package-specific sections */}
            {item.category === 'packages' && (
              <>
                <h2 className="pl-d-h2">
                  {item.workflowTitle || `How the ${item.name} package works`}
                </h2>
                <p className="pl-d-p">{pkgSeo?.definition || item.description}</p>
                {item.workflowSteps && item.workflowSteps.length > 0 && (
                  <div className="pl-steps-strip">
                    {item.workflowSteps.map((st) => (
                      <div key={st.t} className="pl-step-item">
                        <b>{st.t}</b>
                        <span>{st.d}</span>
                      </div>
                    ))}
                  </div>
                )}

                <h2 className="pl-d-h2">Included skills ({item.components.length})</h2>
                <div className="pl-inc-list">
                  {item.components.map((comp) => (
                    <div key={comp.rawName} className="pl-inc-row">
                      <b>{comp.name}</b>
                      <p>{comp.description}</p>
                    </div>
                  ))}
                </div>
                {pkgSeo?.boundary && <p className="pl-boundary-note">{pkgSeo.boundary}</p>}
              </>
            )}

            {/* Skill-specific deep scenario, pain-point & GEO quotable sections */}
            {item.category === 'skills' && (
              <>
                <h2 className="pl-d-h2">What {item.name} does</h2>
                <p className="pl-d-p">{skillSeo?.definition || item.description}</p>

                {skillSeo && (
                  <>
                    <h2 className="pl-d-h2">Who it helps &amp; problems it solves</h2>
                    <p className="pl-d-p">{skillSeo.audienceLead}</p>
                    <div className="pl-scn-grid">
                      {skillSeo.scenarios.map((scn) => (
                        <div key={scn.role} className="pl-scn-card">
                          <span className="pl-scn-role">{scn.role}</span>
                          <h3>{scn.title}</h3>
                          <p>{scn.body}</p>
                        </div>
                      ))}
                    </div>

                    <h2 className="pl-d-h2">Inputs, deliverables &amp; review boundaries</h2>
                    <p className="pl-d-p">{skillSeo.tableLead}</p>
                    <div className="pl-table-wrap">
                      <table className="pl-seo-table">
                        <thead>
                          <tr>
                            <th>What you bring</th>
                            <th>What Noumi delivers</th>
                            <th>How teams verify it</th>
                          </tr>
                        </thead>
                        <tbody>
                          {skillSeo.tableRows.map((row) => (
                            <tr key={row.col1}>
                              <td data-label="What you bring">{row.col1}</td>
                              <td data-label="What Noumi delivers">{row.col2}</td>
                              <td data-label="How teams verify it">{row.col3}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <p className="pl-boundary-note">
                      {skillSeo.boundary}
                      {item.slug === 'conduct-business-research' && (
                        <>
                          {' '}
                          For published research,{' '}
                          <Link href="/plugins/mcp/arxiv">
                            check the original paper on arXiv
                          </Link>{' '}
                          before quoting a result.
                        </>
                      )}
                    </p>
                  </>
                )}
              </>
            )}

            {/* Connector & MCP-specific sections */}
            {(item.category === 'connectors' || item.category === 'mcp') && (
              <>
                <h2 className="pl-d-h2">
                  {item.setup
                    ? `Example workflows with ${item.name}`
                    : `How Noumi uses ${item.name}`}
                </h2>
                <div className="pl-inc-list">
                  {(item.capabilities || []).map((cap) => (
                    <div key={cap} className="pl-inc-row">
                      <b>{cap}</b>
                    </div>
                  ))}
                  {item.category === 'connectors' ? (
                    <div className="pl-inc-row">
                      <b>How to connect {item.name}</b>
                      <p>
                        Select {item.name} in Noumi’s Connectors, sign in and approve access.{' '}
                        {item.slug === 'canva'
                          ? 'Ask Noumi to create a deck or name an existing design to work with.'
                          : item.slug === 'google-drive'
                            ? 'Then ask Noumi about a file or folder by name.'
                            : 'Copy an example above and replace the sample details with your own.'}
                      </p>
                    </div>
                  ) : (
                    item.protocol &&
                    !item.setup && (
                      <div className="pl-inc-row">
                        <b>{item.protocol}</b>
                        <p>{walkthrough?.start}</p>
                      </div>
                    )
                  )}
                </div>
                <p className="pl-boundary-note">{reviewNotes[item.slug]}</p>
                {pairedSkills.length > 0 && (
                  <>
                    <h2 className="pl-d-h2">Skills that pair with {item.name}</h2>
                    <div className="pl-inc-list pl-related-skills">
                      {pairedSkills.map((sk) => (
                        <Link key={sk.slug} href={getPluginDetailPath(sk)} className="pl-inc-row">
                          <b>{sk.name}</b>
                          <ChevronRightIcon />
                        </Link>
                      ))}
                    </div>
                  </>
                )}
              </>
            )}

            {/* Integration-specific sections */}
            {item.category === 'integrations' && (
              <>
                <h2 className="pl-d-h2">Where it fits in your day</h2>
                <p className="pl-d-p">{item.description}</p>
                {item.capabilities && item.capabilities.length > 0 && (
                  <div className="pl-inc-list">
                    {item.capabilities.map((cap) => (
                      <div key={cap} className="pl-inc-row">
                        <b>{cap}</b>
                      </div>
                    ))}
                  </div>
                )}
                <p className="pl-boundary-note">
                  {item.name} inherits your workspace permissions and drafts deliverables or replies
                  for review before anything is shared with external clients.
                </p>
              </>
            )}
          </div>

          {/* Right Metadata Rail (Zero internal IDs or Source Keys) */}
          <aside className="pl-aside" aria-label="Plugin details">
            <div className="pl-aside-r">
              <span>Type</span>
              <span>
                {item.setup ? 'Custom MCP' : cat.singular}
                {item.subType ? ` · ${item.subType}` : ''}
              </span>
            </div>
            {item.components.length > 0 && (
              <div className="pl-aside-r">
                <span>Included skills</span>
                <span>{item.components.length}</span>
              </div>
            )}
            {item.protocol && (
              <div className="pl-aside-r">
                <span>Connection</span>
                <span>{item.protocol}</span>
              </div>
            )}
            <div className="pl-aside-r">
              <span>Status</span>
              <span>
                {item.setup ? 'Custom setup' : item.slug === 'discord' ? 'Custom channel' : 'Live'}
              </span>
            </div>
            {hasSemver && (
              <div className="pl-aside-r">
                <span>Version</span>
                <span>v{item.version}</span>
              </div>
            )}
            <div className="pl-aside-r">
              <span>{item.setup ? 'Provider' : 'Built by'}</span>
              <span>{item.setup?.provider ?? 'Noumi'}</span>
            </div>
            <div className="pl-aside-r">
              <span>Updated</span>
              <span>{item.updated}</span>
            </div>
            <div className="pl-aside-block">
              <span className="lbl">Workflows</span>
              <div className="pl-aside-pills">
                {item.universal ? (
                  <span className="pl-aside-pill">All workflows</span>
                ) : (
                  item.scenarios.map((s) => (
                    <span key={s} className="pl-aside-pill">
                      {PLUGIN_SCENARIO_MAP.get(s)?.short || s}
                    </span>
                  ))
                )}
              </div>
            </div>
          </aside>
        </div>

        {/* Related 3-column grid (same workflow prioritized, always 3 items filling 3 columns) */}
        {!walkthrough && related.length > 0 && (
          <section className="pl-group" style={{ marginTop: 96 }}>
            <div className="pl-group-head">
              <h2>Related {categoryLabel}</h2>
              <Link className="pl-more-link" href={cat.path}>
                View all {categoryLabel} <ArrowRightIcon />
              </Link>
            </div>
            {hasCover ? (
              <div className="pl-gal-grid">
                {related.map((r) => (
                  <DeliverableCard key={r.slug} item={r} />
                ))}
              </div>
            ) : (
              <div className="pl-tool-grid">
                {related.map((r) => (
                  <ToolCard key={r.slug} item={r} />
                ))}
              </div>
            )}
          </section>
        )}
        {relatedResources}
      </div>

      {/* Dark Closing CTA */}
      <div className="pl-endcta-wrap">
        <section className="pl-endcta">
          <div>
            <h2>Complex requirements? Deliver with Noumi.</h2>
            <p>Turn complex project work into deliverables you can confidently share.</p>
          </div>
          <a
            className="pl-cta pl-cta--light"
            href={bottomHref}
            target="_blank"
            rel="noopener noreferrer"
            data-analytics-event="official_cta_clicked"
            data-analytics-cta-id={`plugins_detail_${item.slug}_bottom`}
            data-analytics-placement="cta_band"
            data-analytics-page-type="plugins_detail"
            data-analytics-content-cluster={`plugins_${item.category}`}
            data-analytics-landing-page={landingPage}
            data-analytics-target-path={bottomTargetPath}
          >
            Try Noumi Free
          </a>
        </section>
      </div>
    </main>
  )
}
