'use client'

import { PRESALES_PLAYBOOK_PATH } from '@/lib/site/usecase-library-routes'
import { PluginLink as Link } from './PluginLink'
import {
  memo,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type MouseEvent,
  type SetStateAction,
} from 'react'

import {
  buildPluginAppUrl,
  getAllPlugins,
  getCategoryBySlug,
  getCategorySeo,
  getConstellationNodes,
  getPluginDetailPath,
  PLUGIN_CATEGORIES,
  PLUGIN_SCENARIO_MAP,
  PLUGIN_SCENARIOS,
  PLUGINS_FAQS,
  PLUGINS_HUB_META,
  PLUGINS_PATH,
  type PluginCategoryId,
  type PluginRecord,
  type WorkflowParam,
} from '@/lib/site/plugins-catalog'

import { ArrowRightIcon, CloseIcon, PluginBrandLogo, SearchIcon, WorkflowIcon } from './PluginIcons'
import './plugins.css'

import { DeliverableCard as Deliverable, ToolCard as Tool } from './PluginCards'

const DeliverableCard = memo(function DirectoryCard({ item }: { item: PluginRecord }) {
  return <Deliverable item={item} directory />
})
const ToolCard = memo(Tool)

const FLAGSHIP_TOOL_NAMES = [
  'Salesforce',
  'Google Drive',
  'Slack',
  'Atlassian Rovo',
  'Box',
  'Calendly',
  'Asana',
  'Microsoft Teams',
  'WhatsApp',
]

const roleExamples = [
  {
    role: 'Presales Consultant',
    outcome: 'Prepare a demo around the buyer’s latest questions.',
    slugs: ['salesforce', 'gmail', 'calendly'],
  },
  {
    role: 'Proposal Manager',
    outcome: 'Find approved RFP evidence and flag a missing signature.',
    slugs: ['box-mcp', 'google-drive', 'docusign-mcp'],
  },
  {
    role: 'Business Analyst',
    outcome: 'Turn workshop decisions into requirements with sources.',
    slugs: ['miro-mcp', 'atlassian-rovo', 'notion'],
  },
  {
    role: 'Project Manager',
    outcome: 'Report the next milestone with blockers, owners and dates.',
    slugs: ['asana-mcp', 'microsoft-teams', 'outlook-calendar'],
  },
]

// One visible route per tool at rest. Inspection reveals all matching workflows.
type Point = { x: number; y: number }

function Route({
  from,
  to,
  active,
  dim,
  phase,
  trunk = false,
  direct = false,
}: {
  from: Point
  to: Point
  active: boolean
  dim: boolean
  phase?: number
  trunk?: boolean
  direct?: boolean
}) {
  const dx = to.x - from.x
  const dy = to.y - from.y
  // The three messaging apps connect beneath the Proposals label.
  const d = direct
    ? `M${from.x} ${from.y} C${from.x} ${to.y - 24}, ${from.x + dx * 0.1} ${to.y - 18}, ${to.x} ${to.y}`
    : `M${from.x} ${from.y} C${from.x + dx * 0.44} ${from.y + dy * 0.08}, ${to.x - dx * 0.34} ${to.y - dy * 0.08}, ${to.x} ${to.y}`
  return (
    <g
      className={`pl-wire${trunk ? ' trunk' : ''}${active ? ' active' : ''}${dim ? ' muted' : ''}`}
    >
      <path d={d} />
      {(phase !== undefined || active) && !dim && (
        <g className="pl-signal" style={{ animationDelay: `-${phase ?? 0}s` }}>
          <path d={d} pathLength="100" />
          <path d={d} pathLength="100" />
        </g>
      )}
    </g>
  )
}

// Stable star positions on server and client, with sparse highlights near the arc.
function skyLayer(seed: number, count: number) {
  const sample = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  return Array.from(
    { length: count },
    () => `M${(sample() * 1400).toFixed(1)} ${(sample() * 540).toFixed(1)}h.01`,
  ).join('')
}
const sky = [skyLayer(37, 470), skyLayer(83, 112), skyLayer(109, 41)]
const mobileTools = [
  'Salesforce',
  'Gmail',
  'Google Drive',
  'Slack',
  'Notion',
  'Dropbox',
  'Telegram',
]

function computeConstellationLayout(nodes: PluginRecord[]) {
  const W = 1280
  const H = 326
  const cx = 640
  const cy = 266
  const lensAngles = [204, 245, 295, 336]
  const lensPos: Record<WorkflowParam, { x: number; y: number }> = {
    insights: { x: 0, y: 0 },
    requirements: { x: 0, y: 0 },
    solutions: { x: 0, y: 0 },
    proposals: { x: 0, y: 0 },
  }
  PLUGIN_SCENARIOS.forEach((sc, idx) => {
    const rad = (lensAngles[idx] * Math.PI) / 180
    lensPos[sc.param] = {
      x: cx + 304 * Math.cos(rad),
      y: cy + 118 * Math.sin(rad),
    }
  })

  // Exact equal Euclidean arc-length spacing around the half-ellipse
  const n = nodes.length
  const rx = 578
  const ry = 210
  const startDeg = 183
  const endDeg = 357
  const samples = 1200
  const pts: Array<{ x: number; y: number; s: number }> = []
  let totalLen = 0
  for (let i = 0; i <= samples; i++) {
    const rad = ((startDeg + ((endDeg - startDeg) * i) / samples) * Math.PI) / 180
    const x = cx + rx * Math.cos(rad)
    const y = cy + ry * Math.sin(rad)
    if (i > 0) totalLen += Math.hypot(x - pts[i - 1].x, y - pts[i - 1].y)
    pts.push({ x, y, s: totalLen })
  }

  // Keep the messaging routes below the workflow lines as they approach the wordmark.
  const direct = nodes.filter((item) => !item.scenarios.length)
  const nodePos = nodes.map((nd, i) => {
    const targetS = (totalLen * i) / Math.max(1, n - 1)
    let lo = 0
    let hi = pts.length - 1
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (pts[mid].s < targetS) lo = mid + 1
      else hi = mid
    }
    const slot = direct.indexOf(nd)
    const endpoint = slot < 0 ? undefined : { x: cx, y: cy + (20 * (slot + 1)) / direct.length }
    return { item: nd, x: pts[lo].x, y: pts[lo].y, endpoint }
  })

  return { W, H, cx, cy, lensPos, nodePos }
}

const [topic, scope] = PLUGINS_HUB_META.h1.split(/ (?=for )/, 2)

const allItems = getAllPlugins()
const constellationNodes = getConstellationNodes()
const layout = computeConstellationLayout(constellationNodes)
const searchTerms = new WeakMap<PluginRecord, string>()

function searchableText(item: PluginRecord) {
  const existing = searchTerms.get(item)
  if (existing !== undefined) return existing
  const text = [
    item.name,
    item.rawName,
    item.summary,
    item.description,
    item.categoryLabel,
    ...item.tags,
    ...(item.connectors || []),
    ...item.scenarios.map((s) => PLUGIN_SCENARIO_MAP.get(s)?.label || s),
    ...item.components.map((c) => c.name + ' ' + c.description),
  ]
    .join(' ')
    .toLowerCase()
  searchTerms.set(item, text)
  return text
}

type Workflow = WorkflowParam | 'all'
// A click before React hydrates submits the same workflow that the server already reads.
// Once hydrated, keep filtering in place without changing the current URL.
function workflowButton(value: Workflow, select: (value: Workflow) => void) {
  return {
    form: 'plugin-workflows',
    type: 'submit' as const,
    name: value === 'all' ? undefined : 'workflow',
    value,
    onClick(event: MouseEvent<HTMLButtonElement>) {
      event.preventDefault()
      select(value)
    },
  }
}

const primaryActions = {
  connectors: 'Connect an app in Noumi',
  mcp: 'Set up MCP in Noumi',
  skills: 'Choose a skill in Noumi',
  packages: 'Add a package in Noumi',
  integrations: 'Open your Noumi workspace',
} as const

function CategoryHeroLink({ category }: { category: PluginCategoryId }) {
  const landingPage = PLUGINS_PATH + '/' + category
  const primaryLink = new URL(
    buildPluginAppUrl({ category, placement: 'category_' + category + '_hero', landingPage }),
  )
  return (
    <a
      className="pl-open-app"
      href={primaryLink.href}
      target="_blank"
      rel="noopener noreferrer"
      data-analytics-event="official_cta_clicked"
      data-analytics-placement="hero"
      data-analytics-action="try_in_noumi"
      data-analytics-page-type="plugins_category"
      data-analytics-content-cluster={'plugins_' + category}
      data-analytics-landing-page={landingPage}
      data-analytics-cta-id={'plugins_' + category + '_hero'}
      data-analytics-target-path={primaryLink.pathname + primaryLink.search}
    >
      {primaryActions[category]} <ArrowRightIcon />
    </a>
  )
}

const Constellation = memo(function Constellation({
  workflow,
  setWorkflow,
  category,
}: {
  category: PluginCategoryId | 'all'
  workflow: Workflow
  setWorkflow: Dispatch<SetStateAction<Workflow>>
}) {
  const heroRef = useRef<HTMLElement>(null)
  useEffect(() => {
    const node = heroRef.current
    if (!node || typeof IntersectionObserver === 'undefined') return
    let visible = true
    const sync = () => node.toggleAttribute('data-paused', !visible || document.hidden)
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting
        sync()
      },
      { rootMargin: '16px' },
    )
    observer.observe(node)
    document.addEventListener('visibilitychange', sync)
    sync()
    return () => {
      document.removeEventListener('visibilitychange', sync)
      observer.disconnect()
      node.removeAttribute('data-paused')
    }
  }, [])

  const [hoveredNode, setHoveredNode] = useState<PluginRecord | null>(null)
  const [hoveredLens, setHoveredLens] = useState<WorkflowParam | null>(null)

  const activeLens: WorkflowParam | null = hoveredNode
    ? null
    : hoveredLens || (workflow === 'all' ? null : workflow)

  const inspecting = Boolean(hoveredNode || activeLens)

  const matchedConstellationSlugs = useMemo(() => {
    if (!activeLens) return null
    return new Set(
      constellationNodes
        .filter((nd) => nd.universal || nd.scenarios.includes(activeLens))
        .map((nd) => nd.slug),
    )
  }, [activeLens])

  const hub = { x: layout.cx, y: layout.cy }
  const hubButton = (
    <button
      className="pl-core-hub"
      {...workflowButton('all', setWorkflow)}
      aria-label="Noumi.ai, reset workflow selection"
      data-plugin-action={workflow !== 'all' ? 'select_workflow' : undefined}
      data-plugin-value="all"
    >
      Noumi.ai
    </button>
  )

  return (
    <div className="pl-hero-wrap">
      <section ref={heroRef} className="pl-hero" aria-label="Noumi Plugins overview">
        <svg
          className="pl-sky"
          viewBox="0 0 1400 540"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          {sky.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </svg>
        <div className="pl-hero-head">
          <h1>
            <span className="pl-topic">{topic}</span> <span className="pl-scope">{scope}</span>
          </h1>
          <p>
            {PLUGINS_HUB_META.lead}
            {category !== 'all' && (
              <>
                {' '}
                <CategoryHeroLink category={category} />
              </>
            )}
          </p>
        </div>

        <div className={`pl-stage${inspecting ? ' inspecting' : ''}`}>
          <svg
            className="pl-lines"
            viewBox={`0 0 ${layout.W} ${layout.H}`}
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {PLUGIN_SCENARIOS.map(({ param }, i) => {
              const active = hoveredNode
                ? hoveredNode.scenarios.includes(param)
                : activeLens === param
              return (
                <Route
                  key={param}
                  from={layout.lensPos[param]}
                  to={hub}
                  trunk
                  phase={i * 1.21}
                  active={active}
                  dim={inspecting && !active}
                />
              )
            })}
            {layout.nodePos.map((node, i) => {
              const { item } = node
              const primary = item.scenarios.reduce<WorkflowParam | undefined>(
                (best, id) =>
                  !best ||
                  Math.abs(layout.lensPos[id].x - node.x) <
                    Math.abs(layout.lensPos[best].x - node.x)
                    ? id
                    : best,
                undefined,
              )
              const selected = hoveredNode?.slug === item.slug
              const matched = activeLens && item.scenarios.includes(activeLens)
              const targets =
                selected && primary ? item.scenarios : [matched ? activeLens : primary]
              const active = selected || Boolean(matched || (activeLens && item.universal))
              return targets.map((id) => (
                <Route
                  key={item.slug + id}
                  from={node}
                  to={id ? layout.lensPos[id] : (node.endpoint ?? hub)}
                  direct={!id}
                  phase={i % 3 === 1 ? (i * 1.38) % 5 : undefined}
                  active={active}
                  dim={inspecting && !active}
                />
              ))
            })}
          </svg>

          {layout.nodePos.map(({ item, x, y }) => {
            const hi = hoveredNode
              ? hoveredNode.slug === item.slug
              : Boolean(matchedConstellationSlugs?.has(item.slug))
            const dim = inspecting && !hi
            return (
              <Link
                key={item.slug}
                href={getPluginDetailPath(item)}
                className={`pl-c-node${hi ? ' hi' : ''}${dim ? ' dim' : ''}`}
                style={{ left: `${(x / layout.W) * 100}%`, top: `${(y / layout.H) * 100}%` }}
                aria-label={item.name}
                onMouseEnter={() => setHoveredNode(item)}
                onMouseLeave={() => setHoveredNode(null)}
                onFocus={() => setHoveredNode(item)}
                onBlur={() => setHoveredNode(null)}
              >
                <PluginBrandLogo name={item.name} />
                <span className="pl-node-label" aria-hidden="true">
                  {item.name}
                </span>
              </Link>
            )
          })}

          {PLUGIN_SCENARIOS.map((sc) => {
            const lp = layout.lensPos[sc.param]
            const isAct = hoveredNode
              ? hoveredNode.scenarios.includes(sc.param)
              : activeLens === sc.param
            const dim = inspecting && !isAct && !(hoveredNode && hoveredNode.universal)
            return (
              <button
                key={sc.param}
                {...workflowButton(workflow === sc.param ? 'all' : sc.param, setWorkflow)}
                aria-pressed={workflow === sc.param}
                className={`pl-s-lens${isAct ? ' active' : ''}${dim ? ' dim' : ''}`}
                style={{ left: `${(lp.x / layout.W) * 100}%`, top: `${(lp.y / layout.H) * 100}%` }}
                onMouseEnter={() => setHoveredLens(sc.param)}
                onMouseLeave={() => setHoveredLens(null)}
                onFocus={() => setHoveredLens(sc.param)}
                onBlur={() => setHoveredLens(null)}
                data-plugin-action="select_workflow"
                data-plugin-value={workflow === sc.param ? 'all' : sc.param}
              >
                <WorkflowIcon type={sc.param} />
                <span>{sc.short}</span>
              </button>
            )
          })}

          {hubButton}
        </div>

        {/* Mobile Constellation (<= 768px) */}
        <div className="pl-mobile-stage">
          <svg
            viewBox="0 0 320 160"
            preserveAspectRatio="none"
            className="pl-lines"
            aria-hidden="true"
          >
            {mobileTools.map((name, i) => (
              <Route
                key={name}
                from={{ x: 160 + (i - 3) * 45, y: 30 + (i - 3) ** 2 * 9 }}
                to={{ x: 160 + (i - 3) * 10, y: 122 }}
                active={false}
                dim={false}
                phase={i * 1.62}
              />
            ))}
          </svg>
          {mobileTools.map((name, i) => {
            const nd = constellationNodes.find((node) => node.name === name)
            if (!nd) return null
            const dim = workflow !== 'all' && !nd.universal && !nd.scenarios.includes(workflow)
            return (
              <Link
                key={name}
                href={getPluginDetailPath(nd)}
                aria-label={name}
                className={`pl-c-node${dim ? ' dim' : ''}`}
                style={{
                  left: `${(160 + (i - 3) * 45) / 3.2}%`,
                  top: `${(30 + (i - 3) ** 2 * 9) / 1.6}%`,
                }}
              >
                <PluginBrandLogo name={name} />
                <span className="pl-node-label" aria-hidden="true">
                  {name}
                </span>
              </Link>
            )
          })}
          {hubButton}
        </div>
      </section>
    </div>
  )
})

export function PluginsDirectory({
  activeCategory = 'all',
  initialWorkflow = 'all',
  initialQuery = '',
}: {
  activeCategory?: PluginCategoryId | 'all'
  initialWorkflow?: WorkflowParam | 'all'
  initialQuery?: string
}) {
  const [workflow, setWorkflow] = useState<WorkflowParam | 'all'>(initialWorkflow)
  const [query, setQuery] = useState(initialQuery)
  const categoryConfig = activeCategory === 'all' ? undefined : getCategoryBySlug(activeCategory)

  const countsByCat = useMemo(() => {
    const map: Record<string, number> = { all: allItems.length }
    for (const item of allItems) {
      map[item.category] = (map[item.category] || 0) + 1
    }
    return map
  }, [])

  const baseForWf = useMemo(
    () =>
      activeCategory === 'all' ? allItems : allItems.filter((i) => i.category === activeCategory),
    [activeCategory],
  )

  const byWorkflow = useMemo(
    () =>
      new Map(
        PLUGIN_SCENARIOS.map(({ param }) => [
          param,
          baseForWf.filter((item) => item.universal || item.scenarios.includes(param)),
        ]),
      ),
    [baseForWf],
  )
  const matched = useMemo(() => {
    const q = query.trim().toLowerCase()
    const items = workflow === 'all' ? baseForWf : byWorkflow.get(workflow) || []
    return q ? items.filter((item) => searchableText(item).includes(q)) : items
  }, [byWorkflow, baseForWf, workflow, query])

  const isDefaultAll = activeCategory === 'all' && workflow === 'all' && !query.trim()
  const hasFilters = workflow !== 'all' || Boolean(query.trim())

  const landingPage = activeCategory === 'all' ? PLUGINS_PATH : `${PLUGINS_PATH}/${activeCategory}`
  const closingCtaHref = buildPluginAppUrl({
    category: activeCategory,
    placement:
      activeCategory === 'all' ? 'hub_bottom_cta' : `category_${activeCategory}_bottom_cta`,
    landingPage,
  })
  const closingTargetPath = new URL(closingCtaHref).pathname + new URL(closingCtaHref).search
  const categorySeo = activeCategory === 'all' ? undefined : getCategorySeo(activeCategory)

  return (
    <main className="pl-page" id="main-content" data-plugins-page data-category={activeCategory}>
      <form hidden id="plugin-workflows" action={landingPage + '#browse'} method="get">
        {initialQuery && <input type="hidden" name="q" value={initialQuery} />}
      </form>
      <Constellation category={activeCategory} workflow={workflow} setWorkflow={setWorkflow} />

      {/* Free Library Native Browse Bar (Real semantic links + instant workflow/search filter) */}
      <section
        className="pl-shell pl-browse-bar"
        id="browse"
        data-analytics-placement="browse"
        aria-label="Filter plugins"
      >
        <div className="pl-toolbar">
          <div className="pl-search-row">
            <nav className="pl-seg" aria-label="Plugin categories">
              <Link
                href={PLUGINS_PATH}
                scroll={false}
                className={activeCategory === 'all' ? 'on' : undefined}
                aria-current={activeCategory === 'all' ? 'page' : undefined}
              >
                All <i>{allItems.length}</i>
              </Link>
              {PLUGIN_CATEGORIES.map((cat) => (
                <Link
                  key={cat.id}
                  href={cat.path}
                  scroll={false}
                  className={activeCategory === cat.id ? 'on' : undefined}
                  aria-current={activeCategory === cat.id ? 'page' : undefined}
                >
                  {cat.tabLabel}
                  <i>{countsByCat[cat.id] || 0}</i>
                </Link>
              ))}
            </nav>

            <div className="pl-search-field">
              <SearchIcon />
              <input
                type="search"
                data-plugin-search
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  activeCategory === 'all'
                    ? 'Search plugins, skills, or tools'
                    : `Search ${activeCategory === 'mcp' ? 'MCP servers' : activeCategory}`
                }
                autoComplete="off"
                aria-label="Search plugins"
              />
              {query.trim() && (
                <button
                  className="pl-field-clear"
                  type="button"
                  aria-label="Clear search"
                  data-plugin-action="clear_search"
                  onClick={() => setQuery('')}
                >
                  <CloseIcon />
                </button>
              )}
            </div>
          </div>

          <div className="pl-filter-row">
            <div className="pl-wf-chips" role="group" aria-label="Workflow stages">
              <button
                {...workflowButton('all', setWorkflow)}
                aria-pressed={workflow === 'all'}
                data-plugin-action={workflow !== 'all' ? 'select_workflow' : undefined}
                data-plugin-value="all"
                className={`pl-wf-chip${workflow === 'all' ? ' on' : ''}`}
              >
                All workflows
              </button>
              {PLUGIN_SCENARIOS.map((sc) => {
                const count = byWorkflow.get(sc.param)?.length || 0
                return (
                  <button
                    key={sc.param}
                    {...workflowButton(sc.param, setWorkflow)}
                    aria-pressed={workflow === sc.param}
                    data-plugin-action={workflow !== sc.param ? 'select_workflow' : undefined}
                    data-plugin-value={sc.param}
                    className={`pl-wf-chip${workflow === sc.param ? ' on' : ''}`}
                  >
                    <WorkflowIcon type={sc.param} />
                    <span>{sc.short}</span>
                    <i>{count}</i>
                  </button>
                )
              })}
            </div>

            <div className="pl-result-summary">
              <span role="status">
                {matched.length} {matched.length === 1 ? 'result' : 'results'}
              </span>
              {hasFilters && (
                <button
                  type="button"
                  className="pl-reset-btn"
                  data-plugin-action="reset_filters"
                  onClick={() => {
                    setWorkflow('all')
                    setQuery('')
                  }}
                >
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Unified 3-Column Gallery Workspace */}
      <div className="pl-shell pl-workspace">
        {matched.length === 0 ? (
          <div className="pl-empty-box">
            <h3>No plugins match &ldquo;{query}&rdquo;</h3>
            <p>Try searching for RFP, Notion, Sales, architecture, Telegram, or ROI.</p>
          </div>
        ) : isDefaultAll ? (
          <>
            <section className="pl-group">
              <div className="pl-group-head">
                <div>
                  <h2>Role packages</h2>
                  <p>
                    Add a full role toolkit once and Noumi picks the right workflow for every task.
                  </p>
                </div>
                <Link className="pl-more-link" href="/plugins/packages">
                  View all {countsByCat.packages} <ArrowRightIcon />
                </Link>
              </div>
              <div className="pl-gal-grid">
                {allItems
                  .filter((i) => i.category === 'packages')
                  .slice(0, 6)
                  .map((item) => (
                    <DeliverableCard key={item.slug} item={item} />
                  ))}
              </div>
            </section>

            <section className="pl-group">
              <div className="pl-group-head">
                <div>
                  <h2>Presales &amp; delivery skills</h2>
                  <p>
                    Structured methods producing editable matrices, diagrams, prototypes, and
                    proposals.
                  </p>
                </div>
                <Link className="pl-more-link" href="/plugins/skills">
                  View all {countsByCat.skills} <ArrowRightIcon />
                </Link>
              </div>
              <div className="pl-gal-grid">
                {allItems
                  .filter((i) => i.category === 'skills')
                  .slice(0, 6)
                  .map((item) => (
                    <DeliverableCard key={item.slug} item={item} />
                  ))}
              </div>
            </section>

            <section className="pl-group">
              <div className="pl-group-head">
                <div>
                  <h2>Connected stack &amp; channels</h2>
                  <p>
                    Workplace connectors, live MCP servers, and messaging channels working across
                    deal stages.
                  </p>
                </div>
                <div className="pl-group-links">
                  <Link className="pl-more-link" href="/plugins/connectors">
                    Connectors {countsByCat.connectors} <ArrowRightIcon />
                  </Link>
                  <span className="pl-group-sep" aria-hidden="true">
                    ·
                  </span>
                  <Link className="pl-more-link" href="/plugins/mcp">
                    MCP {countsByCat.mcp} <ArrowRightIcon />
                  </Link>
                  <span className="pl-group-sep" aria-hidden="true">
                    ·
                  </span>
                  <Link className="pl-more-link" href="/plugins/integrations">
                    Integrations {countsByCat.integrations} <ArrowRightIcon />
                  </Link>
                </div>
              </div>
              <div className="pl-tool-grid">
                {FLAGSHIP_TOOL_NAMES.map((nm) => allItems.find((i) => i.name === nm))
                  .filter((i): i is PluginRecord => Boolean(i))
                  .map((item) => (
                    <ToolCard key={item.slug} item={item} />
                  ))}
              </div>
            </section>
          </>
        ) : activeCategory !== 'all' && categoryConfig ? (
          <section className="pl-group">
            <h2 className="pl-sr-only">{categoryConfig.navLabel}</h2>
            {activeCategory === 'packages' || activeCategory === 'skills' ? (
              <div className="pl-gal-grid">
                {matched.map((item) => (
                  <DeliverableCard key={item.slug} item={item} />
                ))}
              </div>
            ) : (
              <div className="pl-tool-grid">
                {matched.map((item) => (
                  <ToolCard key={item.slug} item={item} />
                ))}
              </div>
            )}
          </section>
        ) : (
          <>
            {matched.some((m) => m.category === 'packages' || m.category === 'skills') && (
              <section className="pl-group">
                <div className="pl-group-head">
                  <div>
                    <h2>
                      {query.trim()
                        ? `${matched.length} results for "${query.trim()}"`
                        : PLUGIN_SCENARIO_MAP.get(workflow as WorkflowParam)?.label ||
                          'Matching plugins'}
                    </h2>
                    <p>Packages and skills ready to produce deliverables for this workflow.</p>
                  </div>
                </div>
                <div className="pl-gal-grid">
                  {matched
                    .filter((m) => m.category === 'packages' || m.category === 'skills')
                    .map((item) => (
                      <DeliverableCard key={item.slug} item={item} />
                    ))}
                </div>
              </section>
            )}
            {matched.some((m) => m.category !== 'packages' && m.category !== 'skills') && (
              <section className="pl-group">
                <div className="pl-group-head">
                  <div>
                    <h2>
                      {matched.some((m) => m.category === 'packages' || m.category === 'skills')
                        ? 'Connected tools & channels'
                        : query.trim()
                          ? `${matched.length} results for "${query.trim()}"`
                          : PLUGIN_SCENARIO_MAP.get(workflow as WorkflowParam)?.label ||
                            'Connected tools'}
                    </h2>
                    <p>Connectors, MCP servers, and channels supplying live context here.</p>
                  </div>
                </div>
                <div className="pl-tool-grid">
                  {matched
                    .filter((m) => m.category !== 'packages' && m.category !== 'skills')
                    .map((item) => (
                      <ToolCard key={item.slug} item={item} />
                    ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>

      {isDefaultAll && (
        <section className="pl-shell pl-role-workflows" aria-labelledby="plugin-role-workflows">
          <h2 id="plugin-role-workflows">What teams do with connectors and MCP</h2>
          <ul>
            {roleExamples.map(({ role, outcome, slugs }) => (
              <li key={role}>
                <h3>{role}</h3>
                <p>{outcome}</p>
                <div className="pl-role-tools">
                  {slugs.map((slug) => {
                    const tool = allItems.find((item) => item.slug === slug)
                    if (!tool) return null
                    return (
                      <Link key={slug} href={getPluginDetailPath(tool)}>
                        <PluginBrandLogo name={tool.name} />
                        <span>{tool.name}</span>
                      </Link>
                    )
                  })}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Editorial SEO & FAQ (Hub view) */}
      {activeCategory === 'all' && (
        <section className="pl-shell pl-seo-wrap">
          <div className="pl-seo">
            <h2>What are Noumi plugins?</h2>
            <p>
              Noumi plugins are modular workplace connections and domain methods inside Noumi.
              Connectors and MCP servers pull live files, mail, chat threads, and company records
              across deal stages, while skills and role packages turn that context into editable
              Word, Excel, PowerPoint, HTML, and draw.io deliverables.
            </p>
            <h2>How plugins work</h2>
          </div>
          <div className="pl-how-grid pl-seo-wide">
            <div className="pl-how-card">
              <b>Connect your stack</b>
              <span>
                Connect your CRM, mail and shared drives. Add a custom MCP server if your team keeps
                project decisions or bid evidence in another approved tool.
              </span>
            </div>
            <div className="pl-how-card">
              <b>Add packages or skills</b>
              <span>
                Enable a complete role package or pick single skills for requirements matrices,
                diagrams, and proposals.
              </span>
            </div>
            <div className="pl-how-card">
              <b>Deliver traceable work</b>
              <span>
                Export finished deliverables with line-by-line citations pointing straight back to
                your original files.
              </span>
            </div>
          </div>

          <div className="pl-seo pl-seo--faq">
            <h2>How each plugin category fits your workflow</h2>
            <p>
              Choose connectors and MCP servers for live context, skills and role packages for
              finished deliverables, and integrations to keep work moving from chat or CLI.
            </p>
          </div>
          <div className="pl-seo-wide">
            <div className="pl-table-wrap">
              <table className="pl-seo-table">
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>What it does</th>
                    <th>Best for</th>
                    <th>Typical output</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td data-label="Category">
                      <b>Connectors</b>
                    </td>
                    <td data-label="What it does">
                      Connections to CRM, mail, drives, wikis, and chat
                    </td>
                    <td data-label="Best for">Salesforce, Gmail, Drive, Notion, Slack, Teams</td>
                    <td data-label="Typical output">
                      Draft replies, synced files, and thread recaps
                    </td>
                  </tr>
                  <tr>
                    <td data-label="Category">
                      <b>MCP Servers</b>
                    </td>
                    <td data-label="What it does">
                      Live Model Context Protocol queries to external data
                    </td>
                    <td data-label="Best for">Calendly, Atlassian Rovo, Box, Asana</td>
                    <td data-label="Typical output">
                      Demo times, delivery risks and verified RFP answers
                    </td>
                  </tr>
                  <tr>
                    <td data-label="Category">
                      <b>Skills</b>
                    </td>
                    <td data-label="What it does">
                      Structured single-task presales and BA methods
                    </td>
                    <td data-label="Best for">
                      Technical proposals, RFP response templates, requirements traceability
                      matrices, fit gap analyses, SOW &amp; sales quote templates
                    </td>
                    <td data-label="Typical output">
                      Editable Word, Excel, PowerPoint, HTML, draw.io
                    </td>
                  </tr>
                  <tr>
                    <td data-label="Category">
                      <b>Packages</b>
                    </td>
                    <td data-label="What it does">
                      4 to 10 coordinated skills bundled for one role
                    </td>
                    <td data-label="Best for">
                      Sales, Product, Legal, Finance, Design, Data, HR, Marketing
                    </td>
                    <td data-label="Typical output">
                      End-to-end role deliverables, battlecards &amp; meeting minutes
                    </td>
                  </tr>
                  <tr>
                    <td data-label="Category">
                      <b>Integrations</b>
                    </td>
                    <td data-label="What it does">Mobile IM bots and managed workspace CLI</td>
                    <td data-label="Best for">WhatsApp, Telegram, and Discord</td>
                    <td data-label="Typical output">
                      Proactive RFP alerts, mobile briefs, and Base sync
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="pl-boundary-note">
              Noumi uses the files and sources you authorize. Review pricing, legal changes and
              customer commitments before sharing a draft.
            </p>
          </div>

          <div className="pl-seo pl-seo--faq">
            <h2>Explore related playbooks &amp; free templates</h2>
            <p>
              Pair any plugin with ready-to-inspect deliverables from our free library and
              step-by-step presales workflows.
            </p>
          </div>
          <div className="pl-seo-wide">
            <div className="pl-xlinks-grid">
              <Link href={PRESALES_PLAYBOOK_PATH} className="pl-xlink-card">
                <span>Playbook</span>
                <b>Presales &amp; RFP Workflows</b>
              </Link>
              <Link href="/resources" className="pl-xlink-card">
                <span>Free Library</span>
                <b>Free Templates &amp; AI Skills</b>
              </Link>
              <Link href="/use-cases-library/rfp-compliance-matrix" className="pl-xlink-card">
                <span>Use Case</span>
                <b>RFP Compliance Matrix Replay</b>
              </Link>
            </div>
          </div>

          <div className="pl-seo pl-seo--faq">
            <h2>Frequently asked questions</h2>
            <div className="pl-faq-list">
              {PLUGINS_FAQS.map((faq) => (
                <details key={faq.q} className="pl-faq-item">
                  <summary>{faq.q}</summary>
                  <div className="ans">{faq.a}</div>
                </details>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Editorial SEO & GEO Guide (Category pages) */}
      {categorySeo && (
        <section className="pl-shell pl-seo-wrap">
          <div className="pl-seo">
            <h2>{categorySeo.heading}</h2>
            <p>{categorySeo.definition}</p>
          </div>
          <div className="pl-seo-wide">
            <div className="pl-table-wrap">
              <table className="pl-seo-table">
                <thead>
                  <tr>
                    <th>Focus area</th>
                    <th>What it solves</th>
                    <th>Concrete output</th>
                  </tr>
                </thead>
                <tbody>
                  {categorySeo.rows.map((r) => (
                    <tr key={r.c1}>
                      <td data-label="Focus area">
                        <b>{r.c1}</b>
                      </td>
                      <td data-label="What it solves">{r.c2}</td>
                      <td data-label="Concrete output">{r.c3}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="pl-boundary-note">{categorySeo.boundary}</p>
          </div>
          <div className="pl-seo pl-seo--faq">
            <h2>Related templates &amp; case studies</h2>
          </div>
          <div className="pl-seo-wide">
            <div className="pl-xlinks-grid">
              {categorySeo.crossLinks.map((cl) => (
                <Link key={cl.href} href={cl.href} className="pl-xlink-card">
                  <span>{cl.kind}</span>
                  <b>{cl.label}</b>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Dark Closing CTA Banner */}
      <div className="pl-endcta-wrap">
        <section className="pl-endcta">
          <div>
            <h2>Complex requirements? Deliver with Noumi.</h2>
            <p>Turn complex project work into deliverables you can confidently share.</p>
          </div>
          <a
            className="pl-cta pl-cta--light"
            href={closingCtaHref}
            target="_blank"
            rel="noopener noreferrer"
            data-analytics-event="official_cta_clicked"
            data-analytics-cta-id={`plugins_${activeCategory}_bottom_cta`}
            data-analytics-placement="cta_band"
            data-analytics-page-type={activeCategory === 'all' ? 'plugins_hub' : 'plugins_category'}
            data-analytics-content-cluster={`plugins_${activeCategory}`}
            data-analytics-landing-page={landingPage}
            data-analytics-target-path={closingTargetPath}
          >
            Try Noumi Free
          </a>
        </section>
      </div>
    </main>
  )
}
