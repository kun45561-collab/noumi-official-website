import { Fragment, type ReactNode } from 'react'
import type { ProductUpdate, Media } from '@/payload-types'
import { updatePath, safeDestination, makeSlug } from '@/lib/site/update-fields'
import { Infographic } from './Infographic'
import { Connector, Workspace, SaveExample } from './demos'
export const root = updatePath
export function Stamp({ item }: { item: Pick<ProductUpdate, 'releaseDate' | 'updateType'> }) {
  const date = item.releaseDate?.slice(0, 10)
  return (
    <>
      {date && (
        <time className="wnDate" dateTime={date}>
          {new Date(date).toLocaleDateString('en-US', {
            month: 'long',
            day: 'numeric',
            year: 'numeric',
            timeZone: 'UTC',
          })}
        </time>
      )}
      <span className={'wnBadge wnBadge-' + item.updateType?.toLowerCase()}>{item.updateType}</span>
    </>
  )
}

export function MediaBlock({
  asset,
  alt,
  interactive = true,
}: {
  asset?: Media | number | null
  alt?: string | null
  interactive?: boolean
}) {
  if (!asset || typeof asset === 'number' || !asset.url || !safeDestination(asset.url)) return null
  const description = alt || asset.alt || ''
  const style = {
    width: '100%',
    height: 'auto',
    borderRadius: 18,
    display: 'block',
    marginBottom: 20,
  }
  if (asset.mimeType?.startsWith('video/'))
    return (
      <video
        src={asset.url}
        controls={interactive}
        playsInline
        muted={!interactive}
        preload="metadata"
        aria-label={description}
        style={style}
      />
    )
  // Payload uploads include animated GIFs and media API URLs.
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      alt={description}
      src={asset.url}
      style={style}
      width={asset.width || undefined}
      height={asset.height || undefined}
    />
  )
}
function Demo({ kind, interactive = true }: { kind?: string | null; interactive?: boolean }) {
  switch (kind) {
    case 'infographic':
      return <Infographic interactive={interactive} />
    case 'connector':
      return <Connector />
    case 'workspace':
      return <Workspace />
    case 'save':
      return <SaveExample />
    default:
      return null
  }
}
export function Cover({
  item,
  interactive = false,
}: {
  item: Pick<ProductUpdate, 'previewKind' | 'cover' | 'coverAlt'>
  interactive?: boolean
}) {
  return item.previewKind === 'media' ? (
    <MediaBlock asset={item.cover} alt={item.coverAlt} interactive={interactive} />
  ) : (
    <Demo kind={item.previewKind} interactive={interactive} />
  )
}
function inline(text: string) {
  return text
    .split(/(\*\*[^*]+\*\*)/g)
    .map((part, i) =>
      part.startsWith('**') && part.endsWith('**') && part.length > 4 ? (
        <b key={i}>{part.slice(2, -2)}</b>
      ) : (
        part
      ),
    )
}
type Node = {
  type: string
  children?: Node[]
  text?: string
  tag?: string
  format?: number | string
  listType?: string
  start?: number
  value?: Media | number
  relationTo?: string
  fields?: {
    blockType?: string
    heading?: string
    body?: string
    demo?: string
    url?: string
    newTab?: boolean
  }
}
function plainText(node: Node): string {
  return node.text || (node.children || []).map(plainText).join('')
}
function outline(item: ProductUpdate) {
  const used = new Set(['overview'])
  return ((item.article?.root?.children || []) as Node[]).map((node, index) => {
    const kind = node.fields?.blockType
    const heading =
      node.type === 'heading' && node.tag !== 'h3'
        ? plainText(node).trim()
        : node.type === 'block' && (kind === 'updateExample' || kind === 'updateNote')
          ? node.fields?.heading?.trim()
          : ''
    if (!heading) return { node }
    const original = item.sections?.find((s) => s.heading === heading)
    const base = original?.anchor || makeSlug(heading) || 'section-' + (index + 1)
    let id = base
    for (let i = 2; used.has(id); i++) id = base + '-' + i
    used.add(id)
    return { node, id, label: original?.toc || heading }
  })
}
export function directory(item: ProductUpdate) {
  return [
    ['overview', 'Overview'],
    ...outline(item).flatMap(({ id, label }) => (id && label ? [[id, label]] : [])),
  ]
}
function richNode(node: Node, i: number, id?: string): ReactNode {
  const content = node.children?.map((child, index) => richNode(child, index))
  const fields = node.fields
  switch (node.type) {
    case 'text': {
      let text: ReactNode = node.text
      const fmt = Number(node.format)
      if (fmt & 1) text = <b>{text}</b>
      if (fmt & 2) text = <em>{text}</em>
      if (fmt & 4) text = <s>{text}</s>
      if (fmt & 8) text = <u>{text}</u>
      if (fmt & 16) text = <code>{text}</code>
      return <Fragment key={i}>{text}</Fragment>
    }
    case 'linebreak':
      return <br key={i} />
    case 'heading':
      return node.tag === 'h3' ? (
        <h3 key={i}>{content}</h3>
      ) : (
        <h2 key={i} id={id}>
          {content}
        </h2>
      )
    case 'paragraph':
      return content?.length ? <p key={i}>{content}</p> : null
    case 'quote':
      return <blockquote key={i}>{content}</blockquote>
    case 'list':
      return node.listType === 'number' ? (
        <ol key={i} start={node.start}>
          {content}
        </ol>
      ) : (
        <ul key={i}>{content}</ul>
      )
    case 'listitem':
      return <li key={i}>{content}</li>
    case 'autolink':
    case 'link': {
      const href = fields?.url
      return href && (safeDestination(href) || /^#[a-z0-9-]+$/.test(href)) ? (
        <a
          key={i}
          href={href}
          target={fields?.newTab ? '_blank' : undefined}
          rel={fields?.newTab ? 'noopener noreferrer' : undefined}
        >
          {content}
        </a>
      ) : (
        <Fragment key={i}>{content}</Fragment>
      )
    }
    case 'upload':
      return node.relationTo === 'media' ? <MediaBlock key={i} asset={node.value} /> : null
    case 'block': {
      if (fields?.blockType === 'updateDemo')
        return (
          <div key={i}>
            <Demo kind={fields.demo} />
          </div>
        )
      if (fields?.blockType !== 'updateExample' && fields?.blockType !== 'updateNote') return null
      return (
        <div key={i} id={id} className="scenario-box">
          <div className="scenario-label">{fields.heading}</div>
          {fields.body
            ?.split(/\r?\n/)
            .filter((s) => s.trim())
            .map((line, index) => (
              <p key={index}>{inline(line.trim())}</p>
            ))}
        </div>
      )
    }
    default:
      return <Fragment key={i}>{content}</Fragment>
  }
}
export function ArticleBody({ item }: { item: ProductUpdate }) {
  return outline(item).map(({ node, id }, i) => richNode(node, i, id))
}
