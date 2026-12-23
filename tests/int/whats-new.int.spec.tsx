import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import { BlogTabs } from '@/app/(frontend)/blog/BlogTabs'
import Updates from '@/app/(frontend)/blog/whats-new/page'
import Detail from '@/app/(frontend)/blog/whats-new/[slug]/page'
import updates from '../fixtures/whats-new.json'
vi.mock('@/lib/site/whats-new-cms', async () => {
  const { default: items } = await import('../fixtures/whats-new.json')
  const { toEditor } = await import('@/migrations/20261223_121800_update_editor')
  const converted = items.map((item) => ({ ...item, article: toEditor(item.sections) }))
  return {
    getUpdates: async () => items,
    getUpdate: async (slug: string) => converted.find((x) => x.slug === slug),
  }
})
vi.mock('@/lib/site/official-cms', () => ({
  getOfficialBlogPosts: async () => [{ tags: ['Tutorials'] }],
}))
const parse = (content: React.ReactNode) =>
  new DOMParser().parseFromString(renderToStaticMarkup(content), 'text/html')
it('adds a separate updates destination outside the regular results', () => {
  const doc = parse(
    <BlogTabs activeCategory={null} categories={['Tutorials']}>
      <div>Existing article</div>
    </BlogTabs>,
  )
  expect(doc.querySelector('nav a:last-child')?.getAttribute('href')).toBe('/blog/whats-new')
  expect(doc.querySelector('.blog-results')?.textContent).toBe('Existing article')
})
it('keeps durable links to each update and filters only the timeline', async () => {
  for (const [type, count] of [
    ['all', 3],
    ['new', 2],
    ['improved', 1],
  ] as const) {
    const doc = parse(await Updates({ searchParams: Promise.resolve({ type }) }))
    expect(doc.querySelectorAll('.timeline-item')).toHaveLength(count)
    for (const row of doc.querySelectorAll('.timeline-item')) {
      for (const link of row.querySelectorAll('h2 a,.wnCover,.link-read'))
        expect(link.getAttribute('href')).toBe('/blog/whats-new/' + row.id)
    }
  }
})
it('keeps the product link in the side card only', async () => {
  for (const update of updates) {
    const doc = parse(await Detail({ params: Promise.resolve({ slug: update.slug }) }))
    expect(doc.querySelector('h1')?.textContent).toBe(update.title)
    expect(doc.querySelector('.tpTrial a.noumi-modern-cta')?.textContent).toBe('Try Noumi Free')
    expect(doc.querySelectorAll('.tpTrial li')).toHaveLength(3)
    expect(doc.querySelector('aside a')?.getAttribute('href')).toBe(update.buttonUrl)
    expect(doc.querySelectorAll('a[href^="https://app.noumi.ai"]')).toHaveLength(1)
    expect(doc.querySelector('.wnBody a')).toBeNull()
  }
})

it('links both reading menus to each update’s own sections in document order', async () => {
  for (const update of updates) {
    const doc = parse(await Detail({ params: Promise.resolve({ slug: update.slug }) }))
    const targets = [...doc.querySelectorAll('.wnTop, .wnBody h2, .wnBody .scenario-box')]
    for (const menu of ['.tpNav > div', '.tpNav details']) {
      const anchors = [...doc.querySelectorAll(menu + ' a')]
      expect(anchors.map((a) => a.getAttribute('href'))).toEqual(targets.map((t) => '#' + t.id))
      for (const target of targets) expect(doc.querySelectorAll('#' + target.id)).toHaveLength(1)
    }
  }
})
it('creates unique anchors and renders only safe rich text links', async () => {
  const { ArticleBody, directory } = await import('@/app/(frontend)/blog/whats-new/parts')
  const { toEditor } = await import('@/migrations/20261223_121800_update_editor')
  const article = toEditor([
    { kind: 'section', heading: 'Overview', body: 'Text with **bold**.' },
    { kind: 'section', heading: 'Overview', body: 'The same heading twice.' },
    { kind: 'link', heading: 'Internal', href: '/blog' },
    { kind: 'link', heading: 'Unsafe', href: 'javascript:alert(1)' },
    { kind: 'note', heading: 'Read this', body: 'Check access.' },
  ])
  const item = { article, sections: [] } as unknown as import('@/payload-types').ProductUpdate
  const doc = parse(<ArticleBody item={item} />)
  expect(directory(item).map(([id]) => id)).toEqual([
    'overview',
    'overview-2',
    'overview-3',
    'read-this',
  ])
  expect(doc.querySelectorAll('a')).toHaveLength(1)
  expect(doc.querySelector('a')?.getAttribute('href')).toBe('/blog')
  expect(doc.querySelector('b')?.textContent).toBe('bold')
  expect(doc.querySelector('.scenario-box p')?.textContent).toBe('Check access.')
})
it('retains the original deep links and short labels on migrated updates', async () => {
  const doc = parse(await Detail({ params: Promise.resolve({ slug: updates[0].slug }) }))
  expect(doc.querySelector('#save-as-doc')?.textContent).toContain('Save any agent response')
  expect(doc.querySelector('.tpNav a[href="#save-as-doc"]')?.textContent).toBe(
    'Save a reply as a doc',
  )
  expect(doc.querySelector('#in-practice b')?.textContent).toBe('Infographic')
})
