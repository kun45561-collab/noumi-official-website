import Link from 'next/link'

export function blogCategorySlug(name: string) {
  return name.toLowerCase().trim().replace(/\s+/g, '-')
}

export function BlogTabs({
  activeCategory,
  categories,
  children,
}: {
  activeCategory: string | null
  categories: string[]
  children: React.ReactNode
}) {
  return (
    <div className="blog-catalog" data-filtered={activeCategory !== null}>
      {categories.length > 0 ? (
        <nav aria-label="Filter articles by category" className="blog-filters">
          {[null, ...categories].map((category) => (
            <Link
              aria-current={activeCategory === category ? 'page' : undefined}
              key={category ?? 'all-articles'}
              href={
                category
                  ? `/blog?category=${encodeURIComponent(blogCategorySlug(category))}`
                  : '/blog'
              }
              scroll={false}
            >
              {category ?? 'All'}
            </Link>
          ))}
          <Link href="/blog/whats-new">What’s New</Link>
        </nav>
      ) : null}
      <div className="blog-results">{children}</div>
    </div>
  )
}
