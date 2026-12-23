import Link from 'next/link'
import { getOfficialBlogPosts } from '@/lib/site/official-cms'
import { blogCategorySlug } from '../BlogTabs'
import { getUpdates } from '@/lib/site/whats-new-cms'
import { safeDestination } from '@/lib/site/update-fields'
import { updateMetadata, UpdateSchema } from './seo'
import { root, Stamp, Cover } from './parts'
export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>
}) {
  return updateMetadata(undefined, Boolean((await searchParams).type))
}
export default async function Updates({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>
}) {
  const [posts, { type }, updates] = await Promise.all([
    getOfficialBlogPosts(),
    searchParams,
    getUpdates(),
  ])
  const categories = [...new Set(posts.flatMap((p) => p.tags.slice(0, 1)))]
  const filters = ['All updates', ...new Set(updates.map((x) => x.updateType))]
  const active = filters.find((f) => f.toLowerCase() === type) ?? filters[0]
  const visible = updates.filter((x) => active === filters[0] || x.updateType === active)
  return (
    <>
      <UpdateSchema updates={visible} />
      <h1 className="blog-index-heading">What’s New</h1>
      <div className="wnBar">
        <nav className="blog-filters" aria-label="Blog categories">
          <Link href="/blog">All</Link>
          {categories.map((x) => (
            <Link key={x} href={'/blog?category=' + encodeURIComponent(blogCategorySlug(x))}>
              {x}
            </Link>
          ))}
          <Link aria-current="page" href={root}>
            What’s New
          </Link>
        </nav>
        <nav className="tag-filters" aria-label="Filter updates">
          {filters.map((f, i) => (
            <Link
              key={f}
              className={'tag-filter-btn' + (f === active ? ' active' : '')}
              aria-current={active === f ? 'page' : undefined}
              scroll={false}
              href={i ? root + '?type=' + f.toLowerCase() : root}
            >
              {f}
            </Link>
          ))}
        </nav>
      </div>
      <p className="wnIntro">
        See what’s changed in Noumi and how to use each update in your presales work.
      </p>
      {updates.length === 0 && <p>No updates yet.</p>}
      <div className="list-view timeline-list">
        {visible.map((item) => {
          const url = root + '/' + item.slug
          return (
            <article key={item.slug} className="timeline-item" id={item.slug}>
              <div className="timeline-meta">
                <Stamp item={item} />
              </div>
              <div className="entry-content">
                <h2>
                  <Link href={url}>{item.title}</Link>
                </h2>
                <Link className="wnCover" href={url} aria-label={'View ' + item.title}>
                  <Cover item={item} />
                </Link>
                <p className="entry-summary">{item.summary}</p>
                <div className="entry-actions">
                  <Link href={url} className="link-read">
                    View details →
                  </Link>
                  <a
                    className="link-try"
                    href={safeDestination(item.listUrl) ? item.listUrl! : item.buttonUrl}
                    target="_blank"
                    rel="noopener"
                  >
                    {item.cta} →
                  </a>
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </>
  )
}
