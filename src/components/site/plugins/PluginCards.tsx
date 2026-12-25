import {
  getPackageSeo,
  getPluginDetailPath,
  getSkillSeo,
  PLUGIN_SCENARIO_MAP,
  type PluginRecord,
} from '@/lib/site/plugins-catalog'
import { ArtifactIcon } from './ArtifactIcon'
import { PluginLink as Link } from './PluginLink'
import { PluginBrandLogo } from './PluginIcons'

const FMT_STYLE: Record<string, { label: string; bg: string }> = {
  MD: { label: 'MD', bg: '#2f4c63' },
  JPG: { label: 'JPG', bg: '#345989' },
  Report: { label: 'Report', bg: '#235a50' },
  XLSX: { label: 'XLS', bg: '#107c41' },
  DOCX: { label: 'DOC', bg: '#185abd' },
  PPTX: { label: 'PPT', bg: '#c43e1c' },
  DRAWIO: { label: 'DIO', bg: '#4b3b9a' },
  SVG: { label: 'SVG', bg: '#4b3b9a' },
  HTML: { label: 'HTML', bg: '#0f766e' },
  Skill: { label: 'DOC', bg: '#4b3b9a' },
  PDF: { label: 'PDF', bg: '#b53629' },
}

// The directory uses editorial crops. Detail previews always show the complete artwork.
const directoryCovers: Record<string, string> = {
  'customer-solution-word': '/assets/usecase-library/solution-proposal-library.webp',
  'audience-first-deliverables': '/assets/usecase-library/go-no-go-recommendation-library.webp',
  'map-business-process': '/assets/usecase-library/bpmn-ownership-handoff-library.webp',
}

function previewCrop(crop?: PluginRecord['crop']) {
  if (!crop) return undefined
  const [width, x, y] = crop
  return { width: width + '%', transform: 'translate(-' + x + '%, -' + y + '%)' }
}

function PackageLogos({ connectors, directory }: { connectors?: string[]; directory: boolean }) {
  if (!connectors?.length) return null
  const tools = connectors.slice(0, 3)
  const names = directory ? tools.join(', ') : undefined
  return (
    <div
      className="pl-cover-logos"
      role={directory ? 'img' : undefined}
      aria-label={names}
      aria-hidden={directory ? undefined : true}
      title={names}
    >
      {tools.map((name) => (
        <PluginBrandLogo key={name} name={name} />
      ))}
    </div>
  )
}

export function DeliverableCard({
  item,
  directory = false,
}: {
  item: PluginRecord
  directory?: boolean
}) {
  const isPkg = item.category === 'packages'
  const directoryPackage = directory && isPkg
  const fmt = FMT_STYLE[item.format || 'Skill'] ?? FMT_STYLE.Skill
  const altText =
    (isPkg ? getPackageSeo(item.slug)?.previewAlt : getSkillSeo(item.slug)?.previewAlt) ||
    `${item.name} deliverable preview`
  const cover = (directory && directoryCovers[item.slug]) || item.cover
  const title = <h3 className="pl-gal-title">{item.name}</h3>
  const badge = isPkg ? (
    <PackageLogos connectors={item.connectors} directory={directory} />
  ) : (
    <div className="pl-cover-mark" aria-hidden="true">
      <span className="fmt" style={{ background: fmt.bg }}>
        {fmt.label}
      </span>
    </div>
  )
  const meta = directoryPackage ? null : isPkg ? (
    <>
      <b>Package</b> · {item.components.length} skills
    </>
  ) : (
    <>
      <b>Skill</b> · {item.scenarios.map((s) => PLUGIN_SCENARIO_MAP.get(s)?.short || s).join(' · ')}
    </>
  )
  return (
    <div className="pl-gal-cell">
      <Link
        className={directoryPackage ? 'pl-gal-card pl-gal-card--package' : 'pl-gal-card'}
        href={getPluginDetailPath(item)}
      >
        <div
          className="pl-cover-box"
          data-orient={directory ? item.orient || 'landscape' : undefined}
          data-framed={cover?.endsWith('-library.webp') || undefined}
          style={{ background: item.tint || '#ebe6fb' }}
        >
          {cover && (
            <div className="pl-cover-sheet">
              <img
                src={cover}
                style={directory ? previewCrop(item.crop) : undefined}
                alt={item.coverAlt || altText}
                width={640}
                height={440}
                loading="lazy"
              />
            </div>
          )}
          {directory && badge}
        </div>
        {directoryPackage ? (
          <div className="pl-package-heading">
            {title}
            <span
              className="pl-package-count"
              title={item.components.map((skill) => skill.name).join(', ')}
            >
              <ArtifactIcon kind="list" folder />
              {item.components.length} {item.components.length === 1 ? 'skill' : 'skills'}
            </span>
          </div>
        ) : (
          title
        )}
        <p className="pl-gal-desc">{item.summary}</p>
        {meta && (
          <div className="pl-gal-meta">
            {directory ? (
              meta
            ) : (
              <>
                <span>{meta}</span>
                {badge}
              </>
            )}
          </div>
        )}
      </Link>
    </div>
  )
}

export function ToolCard({ item }: { item: PluginRecord }) {
  const wfText = item.universal
    ? 'All workflows'
    : item.scenarios.map((s) => PLUGIN_SCENARIO_MAP.get(s)?.short || s).join(' · ')
  return (
    <Link className="pl-tool-card" href={getPluginDetailPath(item)}>
      <div className="pl-tool-head">
        <PluginBrandLogo name={item.name} className="pl-tool-logo" />
        <span className="pl-tool-kind">{item.categoryLabel}</span>
      </div>
      <h3>{item.name}</h3>
      <p>{item.summary}</p>
      <div className="pl-tool-wf">{wfText}</div>
    </Link>
  )
}
