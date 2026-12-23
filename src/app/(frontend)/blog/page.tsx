import { NextSteps } from '@/components/site/NextSteps'
import { pageGraph } from '@/lib/site/page-evidence'
import { createManagedMetadata, getManagedJsonLd } from '@/lib/site/managed-settings'
import Link from 'next/link'

import { StructuredData } from '@/components/site/StructuredData'
import { BlogCoverVideo } from '@/components/site/blog/BlogCoverVideo'
import { getOfficialBlogPosts } from '@/lib/site/official-cms'
import { getVideoCover } from '@/lib/site/media-optimizations'
import { BLOG_PAGE_JSON_LD, OFFICIAL_JSON_LD_PAGE_META } from '@/lib/site/json-ld'

import { BlogTabs, blogCategorySlug } from './BlogTabs'
import './blog-shared.css'
import './blog-index.css'

/**
 * Blog 列表 metadata
 */
export async function generateMetadata() {
  const meta = OFFICIAL_JSON_LD_PAGE_META.blog

  return createManagedMetadata({
    title: meta.title,
    description: meta.description,
    pathname: meta.pathname,
  })
}

export default async function BlogIndexPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string | string[] }>
}) {
  const [posts, query] = await Promise.all([getOfficialBlogPosts(), searchParams])
  const categories = [...new Set(posts.flatMap((post) => post.tags.slice(0, 1)))]
  const activeCategory =
    categories.find((name) => blogCategorySlug(name) === query.category) ?? null
  const articles = activeCategory ? posts.filter((post) => post.tags[0] === activeCategory) : posts
  const featuredSlug = posts[0]?.slug

  return (
    <main className="noumi-blog blog-index">
      <link
        rel="preload"
        href="/assets/fonts/font-8.woff2"
        as="font"
        type="font/woff2"
        crossOrigin="anonymous"
      />
      <StructuredData
        data={
          pageGraph('/blog', await getManagedJsonLd('/blog', BLOG_PAGE_JSON_LD), {
            posts: articles,
          })!
        }
      />

      <div className="blog-frame">
        <h1 className="blog-index-heading">Presales Guides &amp; Insights</h1>

        <BlogTabs categories={categories} activeCategory={activeCategory}>
          {articles.length ? (
            <ul className="blog-list">
              {articles.map((post) => {
                const isFeatured = post.slug === featuredSlug
                const meta = [post.tags[0], post.publishedAt].filter(Boolean).join(' · ')
                const excerpt = post.excerpt || post.lead
                // These sizes belong to this specific CMS asset. Replacement covers use their own URL.
                const hasSizes =
                  post.slug === 'technical-proposal-format' &&
                  post.coverImage?.url === '/api/media/file/technical-proposal-format-1280.webp'
                const coverVideo = getVideoCover(post.coverImage?.url)

                return (
                  <li
                    className="blog-entry"
                    data-featured={isFeatured || undefined}
                    data-tag={post.tags[0] ?? ''}
                    key={post.slug}
                  >
                    <Link className="blog-entry-link" href={`/blog/${post.slug}`} prefetch={false}>
                      {coverVideo ? (
                        <div className="blog-entry-media">
                          <BlogCoverVideo
                            src={coverVideo.mp4}
                            poster={coverVideo.poster}
                            width={coverVideo.width}
                            height={coverVideo.height}
                            label={post.coverImage?.alt || post.title}
                          />
                        </div>
                      ) : post.coverImage?.url ? (
                        <div className="blog-entry-media">
                          <img
                            alt={post.coverImage.alt?.trim() || post.title}
                            fetchPriority={isFeatured ? 'high' : undefined}
                            loading={isFeatured ? 'eager' : 'lazy'}
                            decoding="async"
                            src={post.coverImage.url}
                            srcSet={
                              hasSizes
                                ? [480, 800, 1280, 1672]
                                    .map(
                                      (w) =>
                                        '/assets/blog/technical-proposal-format/cover-50269ae4-' +
                                        w +
                                        '.webp ' +
                                        w +
                                        'w',
                                    )
                                    .join(', ')
                                : undefined
                            }
                            sizes={
                              hasSizes
                                ? '(max-width: 767px) 90vw, (max-width: 1328px) 48vw, 634px'
                                : undefined
                            }
                            width={post.coverImage.width ?? undefined}
                            height={post.coverImage.height ?? undefined}
                          />
                        </div>
                      ) : null}

                      <div className="blog-entry-copy">
                        <h2>{post.title}</h2>
                        {excerpt ? <p className="blog-entry-excerpt">{excerpt}</p> : null}
                        {meta || post.readingTime ? (
                          <p className="blog-meta">
                            {meta ? <span>{meta}</span> : null}
                            {post.readingTime ? (
                              <span className="blog-entry-reading-time">{post.readingTime}</span>
                            ) : null}
                          </p>
                        ) : null}
                      </div>
                    </Link>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="blog-empty">No articles yet.</p>
          )}
        </BlogTabs>
      </div>
      <NextSteps page="blog" />
    </main>
  )
}
