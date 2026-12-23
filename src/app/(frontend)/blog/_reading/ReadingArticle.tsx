import Link from 'next/link'
import { Fragment, type ReactNode } from 'react'
import type { OfficialBlogPostView } from '@/lib/site/official-cms'
import { lines, headings, type Reading, type Block } from '@/lib/site/reading-settings'
import { renderMarkdownToHtml } from '@/lib/site/markdown'
import Contents from './Contents'
import './sample.css'

function Callout({ b }: { b: Block }) {
  if (b.kind === 'summary')
    return (
      <blockquote className="tpSummary">
        <p>
          <strong>{b.title}</strong>
        </p>
        <ul>
          {lines(b.body).map((x, i) => (
            <li key={i}>{x}</li>
          ))}
        </ul>
      </blockquote>
    )
  return (
    <aside className="tpInline" aria-label={b.title}>
      <strong>{b.title}</strong>
      <p>{b.body}</p>
      {b.kind === 'resource' && b.file && (
        <p>
          <a href={b.file} download>
            {b.download || 'Download template'} ↓
          </a>
        </p>
      )}
      {b.url && <a href={b.url}>{b.label} →</a>}
    </aside>
  )
}
export default function ReadingArticle({
  post,
  config: c,
  seo,
  html,
}: {
  post: OfficialBlogPostView
  config: Reading
  seo: ReactNode
  html: string
}) {
  const hs = headings(post.markdownContent || '')
  const ids = Array.from(html.matchAll(/<h2 id="([^"]+)"/g), (m) => m[1])
  const sections = hs.map((h, i) => [ids[i], c.short[h] || h]).filter(([id]) => !!id)
  if (post.faqItems.length) sections.push(['blog-faq-title', 'FAQs'])
  const href = (h: string) =>
    h === '@faq' && post.faqItems.length ? 'blog-faq-title' : ids[hs.indexOf(h)]
  const trial =
    c.trial === 'hide'
      ? null
      : c.trial === 'default'
        ? {
            label: 'Try Noumi Free',
            title: 'Try Noumi',
            body: 'Bring your project files and notes together in one workspace.',
            url: 'https://app.noumi.ai/auth',
            items: [],
          }
        : {
            label: c.trialLabel || 'Try Noumi Free',
            url: c.trialUrl || 'https://app.noumi.ai/auth',
            title: c.trialTitle,
            body: c.trialBody,
            items: lines(c.benefits),
          }
  const cover = post.coverImage?.url || c.cover
  const isProposal = post.slug === 'technical-proposal-format'
  const original = '/assets/blog/technical-proposal-format/cover-50269ae4-1280.webp'
  const responsive =
    cover === original ||
    (isProposal && cover === '/api/media/file/technical-proposal-format-1280.webp')
  const publication = post.publishedAt?.replace(/^([A-Z][a-z]{2} \d{1,2}, \d{4})$/, '$1 UTC')
  const published =
    isProposal && publication && Number.isFinite(Date.parse(publication))
      ? new Date(publication)
      : null
  const Duration = published ? 'span' : Fragment
  const graph = (post.structuredData as { '@graph'?: { dateModified?: unknown }[] } | null)?.[
    '@graph'
  ]
  const modified = graph?.[0]?.dateModified
  const date =
    typeof modified === 'string' && Number.isFinite(Date.parse(modified))
      ? modified
      : post.updatedAt
  const chunks = html.split(/(?=<h2 id=")/)
  const blocks = (after: string) =>
    c.blocks.filter((b) => !b.hidden && b.after === after).map((b) => <Callout key={b.id} b={b} />)
  return (
    <main className="noumi-blog blog-article tp">
      {seo}
      <article>
        <header className="tpHero">
          <div>
            <div className="tpCrumbs">
              <Link href="/blog" prefetch={false}>Blog</Link>
              {post.tags[0] && (
                <>
                  <span>/</span>
                  {post.tags[0]}
                </>
              )}
            </div>
            <h1>{post.title}</h1>
            <p>{c.intro || post.lead || post.excerpt}</p>
            <div className="tpActions">
              {c.primary && href(c.target) && (
                <a className="tpWord" href={'#' + href(c.target)}>
                  {c.primary} <span aria-hidden="true">↓</span>
                </a>
              )}
              {c.secondary && href(c.secondTarget) && (
                <a href={'#' + href(c.secondTarget)}>
                  {c.secondary} <span aria-hidden="true">↓</span>
                </a>
              )}
            </div>
            <div className="tpMeta" data-dated={published ? 'true' : undefined}>
              {published && (
                <time dateTime={published.toISOString().slice(0, 10)}>
                  Published{' '}
                  {published.toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                    timeZone: 'UTC',
                  })}
                </time>
              )}
              {date && (
                <time dateTime={date}>
                  Updated{' '}
                  {new Date(date).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                    timeZone: 'UTC',
                  })}
                </time>
              )}
              {post.readingTime && (
                <Duration>
                  <span aria-hidden="true">·</span>
                  <svg
                    aria-hidden="true"
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                  >
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 6v6l4 2" />
                  </svg>
                  {post.readingTime}
                  {/min$/i.test(post.readingTime) ? ' read' : ''}
                </Duration>
              )}
            </div>
          </div>
          {cover && (
            <div className="tpCover">
              <img
                src={cover}
                alt={post.coverImage?.alt || c.alt || post.title}
                width={1672}
                height={941}
                fetchPriority="high"
                srcSet={
                  responsive
                    ? [480, 800, 1280, 1672]
                        .map((w) => original.replace('1280.webp', w + '.webp') + ' ' + w + 'w')
                        .join(', ')
                    : undefined
                }
                sizes={
                  responsive
                    ? '(max-width: 720px) calc(100vw - 40px), (max-width: 800px) 680px, (max-width: 1408px) 41.23vw, 581px'
                    : undefined
                }
              />
            </div>
          )}
        </header>
        <div className="tpGrid">
          <Contents sections={sections} trial={trial} />
          <div className="tpText">
            <div className="blog-prose">
              {blocks('')}
              {chunks.map((chunk, i) => {
                const section = html.startsWith('<h2 id="') ? i : i - 1
                return (
                  <div key={i} className="tpChapter">
                    <div className="tpCopy" dangerouslySetInnerHTML={{ __html: chunk }} />
                    {section >= 0 && hs[section] && blocks(hs[section])}
                  </div>
                )
              })}
            </div>
            {post.faqItems.length > 0 && (
              <section className="blog-faq blog-reading-width" aria-labelledby="blog-faq-title">
                <h2 id="blog-faq-title">Frequently asked questions</h2>
                {post.faqItems.map((x) => (
                  <details key={x.id}>
                    <summary>{x.question}</summary>
                    <div
                      className="blog-prose"
                      dangerouslySetInnerHTML={{ __html: renderMarkdownToHtml(x.answerMarkdown) }}
                    />
                  </details>
                ))}
              </section>
            )}
            {post.relatedPosts.length > 0 && (
              <aside
                className="blog-related blog-reading-width"
                aria-labelledby="blog-related-title"
              >
                <h2 id="blog-related-title">More from the blog</h2>
                <ul>
                  {post.relatedPosts.map((x) => (
                    <li key={x.slug}>
                      <a href={'/blog/' + x.slug}>
                        {x.coverImage?.url && (
                          <img
                            loading="lazy"
                            src={x.coverImage.url}
                            alt={x.coverImage.alt || x.title}
                          />
                        )}
                        {x.title}
                      </a>
                    </li>
                  ))}
                </ul>
              </aside>
            )}
          </div>
          <aside className="tpTools" aria-label="Article resources">
            {trial && (
              <div className="tpTrial">
                <h2>{trial.title}</h2>
                <p>{trial.body}</p>
                <ul>
                  {trial.items.map((item, i) => (
                    <li key={i}>
                      <svg
                        aria-hidden="true"
                        width="17"
                        height="21"
                        viewBox="0 0 22 24"
                        fill="none"
                      >
                        <path d="m4 12 5 5L19 7" stroke="#c58a22" strokeWidth="1.5" />
                      </svg>
                      {item}
                    </li>
                  ))}
                </ul>
                <a
                  className="tpTry noumi-modern-cta"
                  href={trial.url}
                  data-analytics-event="official_cta_clicked"
                  data-analytics-cta-id="blog_proposal_sidebar_try_free"
                  data-analytics-placement="sidebar"
                  data-analytics-target-path={new URL(trial.url, 'https://noumi.ai').pathname}
                >
                  {trial.label}
                </a>
              </div>
            )}
            {c.caseUrl && (
              <div className="tpCase">
                <span>{c.caseLabel}</span>
                <h2>{c.caseTitle}</h2>
                <p>{c.caseBody}</p>
                <a href={c.caseUrl}>
                  {c.caseImage && (
                    <img
                      src={c.caseImage}
                      alt={c.caseAlt}
                      width="640"
                      height="396"
                      loading="lazy"
                    />
                  )}
                  <span>
                    {c.caseLink || 'View example'} <span aria-hidden="true">→</span>
                  </span>
                </a>
              </div>
            )}
          </aside>
        </div>
      </article>
    </main>
  )
}
