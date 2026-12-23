import ReadingArticle from '../_reading/ReadingArticle'
import { settings } from '@/lib/site/reading-settings'
import { createManagedMetadata, getManagedJsonLd } from '@/lib/site/managed-settings'
import { pageGraph } from '@/lib/site/page-evidence'
import { StructuredData } from '@/components/site/StructuredData'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { OfficialContentSections } from '@/components/site/official/OfficialContentSections'
import { OfficialRawHtml } from '@/components/site/official/OfficialRawHtml'
import { BlogCoverVideo } from '@/components/site/blog/BlogCoverVideo'
import { getOfficialBlogPost } from '@/lib/site/official-cms'
import { getVideoCover } from '@/lib/site/media-optimizations'
import { renderMarkdownToHtml } from '@/lib/site/markdown'

import '../blog-shared.css'
import './blog-article.css'

const examples: Record<string, [string, string]> = {
  'ai-for-solution-engineers-learning-new-technology': [
    '/resources/technical-research-synthesis-for-notion',
    'Try the technical research skill',
  ],
  'technical-proposal-format': [
    '/use-cases-library/solution-proposal',
    'See a solution proposal example',
  ],
  'how-to-build-a-poc-fast-with-ai': [
    '/resources/poc-success-criteria',
    'See a PoC success criteria example',
  ],
  'agentic-workspace': ['/features/autonomous-execution', 'See how Noumi carries out a project'],
  'how-to-prepare-for-a-technical-discovery-call-with-ai': [
    '/resources/discovery-call-preparation-brief',
    'Open the discovery call preparation brief',
  ],
  'how-to-handle-technical-objections-in-sales-calls-with-ai': [
    '/resources/technical-sales-objection-handling-skill',
    'Try the technical objection handling skill',
  ],
}

/** Fix the imported Pricing subheads without changing heading IDs or example code. */
function articleBody(slug: string, markdown: string) {
  const html = renderMarkdownToHtml(markdown)
  if (slug !== 'best-seo-content-writer-tools') return html
  return html.replace(/<h4( id="pricing(?:-\d+)?">[^\n]*?Pricing<\/a>)<\/h4>/g, '<h3$1</h3>')
}

/**
 * 博客详情 props
 */
type BlogPostPageProps = {
  /** 路由参数 */
  params: Promise<{ slug: string }>
}

/**
 * 生成文章 metadata
 * @param props 路由参数
 * @returns metadata
 */
export async function generateMetadata(props: BlogPostPageProps) {
  const { slug } = await props.params
  const post = await getOfficialBlogPost(slug)

  if (!post) {
    return {}
  }

  const metadata = await createManagedMetadata({
    title: post.metaTitle || post.title,
    description: post.metaDescription || post.excerpt || post.lead || '',
    image: post.ogImage?.url,
    pathname: `/blog/${post.slug}`,
    type: 'article',
  })
  if (
    process.env.OPEN_NEXT_LOCAL_BINDINGS === 'true' &&
    post.renderMode === 'markdown' &&
    settings.safeParse(post.readingLayout).data?.enabled
  ) {
    const canonical = 'https://noumi.ai/blog/' + post.slug
    const graph = (post.structuredData as { '@graph'?: { image?: unknown }[] } | null)?.['@graph']
    const image = post.ogImage?.url || post.coverImage?.url || graph?.[0]?.image
    const images = typeof image === 'string' ? { images: [image] } : {}
    return {
      ...metadata,
      robots: { index: false, follow: false },
      alternates: { ...metadata.alternates, canonical },
      openGraph: {
        ...metadata.openGraph,
        type: 'article' as const,
        title: post.title,
        url: canonical,
        ...images,
      },
      twitter: {
        ...metadata.twitter,
        card: 'summary_large_image' as const,
        title: post.title,
        ...images,
      },
    }
  }
  return metadata
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const { slug } = await params
  const post = await getOfficialBlogPost(slug)

  if (!post) {
    notFound()
  }

  const structuredData = await getManagedJsonLd(
    `/blog/${slug}`,
    typeof post.structuredData === 'object' ? post.structuredData : null,
  )
  const seo =
    structuredData && typeof structuredData === 'object' ? (
      <StructuredData
        data={
          '@graph' in structuredData && Array.isArray(structuredData['@graph'])
            ? pageGraph('/blog/' + slug, structuredData)!
            : structuredData
        }
      />
    ) : null

  if (post.renderMode === 'html') {
    return (
      <div className="noumi-blog blog-legacy">
        {seo}
        <OfficialRawHtml html={post.htmlContent || ''} />
      </div>
    )
  }

  const example = examples[slug]
  if (post.renderMode === 'markdown' && post.readingLayout) {
    const config = settings.safeParse(post.readingLayout)
    if (config.success && config.data.enabled) {
      return (
        <ReadingArticle
          post={post}
          config={config.data}
          seo={seo}
          html={articleBody(slug, post.markdownContent || '')}
        />
      )
    }
  }

  const meta = [post.tags[0], post.author, post.publishedAt, post.readingTime].filter(Boolean)
  const lead = post.lead || post.excerpt
  const coverVideo = getVideoCover(post.coverImage?.url)

  return (
    <main className="noumi-blog blog-article">
      <link
        rel="preload"
        href="/assets/fonts/font-8.woff2"
        as="font"
        type="font/woff2"
        crossOrigin="anonymous"
      />
      {seo}
      <article className="blog-frame">
        <header className="blog-article-header">
          <Link className="blog-back" href="/blog">
            ← Blog
          </Link>
          <h1>{post.title}</h1>
          {meta.length > 0 ? <p className="blog-meta">{meta.join(' · ')}</p> : null}
          {example && (
            <Link href={example[0]} className="blog-example">
              {example[1]} <span aria-hidden="true">→</span>
            </Link>
          )}
        </header>

        {coverVideo ? (
          <figure className="blog-article-cover">
            <BlogCoverVideo
              src={coverVideo.mp4}
              poster={coverVideo.poster}
              width={coverVideo.width}
              height={coverVideo.height}
              label={post.coverImage?.alt || `${post.title} cover`}
            />
          </figure>
        ) : post.coverImage?.url ? (
          <figure className="blog-article-cover">
            <img
              alt={post.coverImage.alt || `${post.title} cover`}
              fetchPriority="high"
              src={post.coverImage.url}
              width={post.coverImage.width ?? undefined}
              height={post.coverImage.height ?? undefined}
              decoding="async"
            />
          </figure>
        ) : null}

        {lead ? <p className="blog-article-lead blog-reading-width">{lead}</p> : null}

        {post.renderMode === 'markdown' ? (
          <div
            className="blog-article-body blog-prose"
            dangerouslySetInnerHTML={{ __html: articleBody(slug, post.markdownContent || '') }}
          />
        ) : (
          <div className="blog-article-sections">
            <OfficialContentSections article sections={post.sections} />
          </div>
        )}

        {post.faqItems.length ? (
          <section className="blog-faq blog-reading-width" aria-labelledby="blog-faq-title">
            <h2 id="blog-faq-title">Frequently asked questions</h2>
            {post.faqItems.map((item) => (
              <details key={item.id}>
                <summary>{item.question}</summary>
                <div
                  className="blog-prose"
                  dangerouslySetInnerHTML={{ __html: renderMarkdownToHtml(item.answerMarkdown) }}
                />
              </details>
            ))}
          </section>
        ) : null}

        {post.relatedPosts.length ? (
          <aside className="blog-related blog-reading-width" aria-labelledby="blog-related-title">
            <h2 id="blog-related-title">More from the blog</h2>
            <ul>
              {post.relatedPosts.map((related) => (
                <li key={related.slug}>
                  <Link href={`/blog/${related.slug}`}>
                    {related.coverImage?.url ? (
                      <img src={related.coverImage.url} alt="" loading="lazy" />
                    ) : null}
                    <span>{related.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </aside>
        ) : null}
      </article>
    </main>
  )
}
