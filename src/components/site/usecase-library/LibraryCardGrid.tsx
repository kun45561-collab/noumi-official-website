import Link from 'next/link'
import { recoverCover } from '../recover-library-cover'
import { FileIcon } from './workspace/FileIcon'
import type { CardOutput } from './card-outputs'
import styles from './library.module.css'

export type LibraryCard = {
  slug: string
  href: string
  title: string
  description: string
  cover: string
  alt: string
  tags: string[]
  outputs: CardOutput[]
  initialViews: number
}
// The site's body font gives the curly apostrophe a full-width advance.
export function normalizeApostrophes(value: string) {
  return value
    .replace(/(?<=[A-Za-z0-9])’(?=[A-Za-z0-9])/g, "'")
    .replace(
      /(?<=[A-Za-z0-9])(?:[ \u00A0\u3000]+['’][ \u00A0\u3000]*|['’][ \u00A0\u3000]+)(?=(?:s|t|d|m|re|ve|ll)\b)/gi,
      "'",
    )
}

export function coverCandidates(cover: string) {
  if (!cover.endsWith('-library.webp')) return undefined
  return [360, 640, 880].map((size) =>
    (size === 880 ? cover : cover.replace('.webp', '-' + size + '.webp')) + ' ' + size + 'w',
  ).join(', ')
}

function Eye() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      aria-hidden="true"
    >
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

export function LibraryCardGrid({
  cards,
  label,
  heading = 'h2',
  eagerCount = 0,
  viewCounts,
  previewCounts = false,
}: {
  cards: LibraryCard[]
  label: string
  heading?: 'h2' | 'h3'
  eagerCount?: number
  viewCounts?: Partial<Record<string, number>>
  previewCounts?: boolean
}) {
  const Heading = heading
  return (
    <ul className={styles.grid} aria-label={label}>
      {cards.map((c, index) => {
        const views = (viewCounts?.[c.slug] ?? c.initialViews).toLocaleString('en-US')
        const viewLabel = previewCounts ? 'Preview view count' : 'Views'
        return (
          <li key={c.slug} className={styles.card}>
            <Link href={c.href} aria-labelledby={'case-' + c.slug} aria-describedby={'outputs-' + c.slug}>
              <div className={styles.cover} data-case-cover={c.slug}>
                <div className={styles.coverSheet}>
                  <img
                    ref={recoverCover}
                    onError={(event) => recoverCover(event.currentTarget)}
                    src={c.cover}
                    srcSet={coverCandidates(c.cover)}
                    fetchPriority={index === 0 && eagerCount > 0 ? 'high' : undefined}
                    sizes="(max-width: 760px) 84vw, (max-width: 1100px) 42vw, 305px"
                    alt={normalizeApostrophes(c.alt)}
                    width="880"
                    height="545"
                    loading={index < eagerCount ? 'eager' : 'lazy'}
                    decoding="async"
                  />
                </div>
              </div>
              <div className={styles.cardCopy}>
                <Heading id={'case-' + c.slug} className={styles.cardTitle}>
                  {normalizeApostrophes(c.title)}
                </Heading>
                {c.tags.length > 0 && (
                  <span className={styles.tags}>
                    {c.tags.slice(0, 2).map((tag) => (
                      <span key={tag}>{normalizeApostrophes(tag)}</span>
                    ))}
                  </span>
                )}
                <p>{normalizeApostrophes(c.description)}</p>
                <div className={styles.cardMeta}>
                  <span className={styles.outputs} id={'outputs-' + c.slug} data-case-outputs>
                    <span className={styles.sr}>Outputs: </span>
                    {c.outputs.map(({ format, label, count }) => (
                      <span key={label} className={styles.output}>
                        <FileIcon name={label} format={format} alt={label + ' file icon'} />
                        {label}
                        {count > 1 && <span className={styles.outputCount}>×{count}</span>}
                      </span>
                    ))}
                  </span>
                  <span className={styles.views} title={viewLabel + ': ' + views}>
                    <Eye />
                    <span className={styles.sr}>{viewLabel + ': '}</span>
                    {views}
                  </span>
                </div>
              </div>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
