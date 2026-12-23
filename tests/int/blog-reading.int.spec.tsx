import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import BlogPostPage from '@/app/(frontend)/blog/[slug]/page'
import { getOfficialBlogPost } from '@/lib/site/official-cms'
import { headings, invalid, settings } from '@/lib/site/reading-settings'

vi.mock('next/navigation', () => ({ useRouter: () => ({}) }))
vi.mock('@/lib/site/managed-settings', () => ({
  getManagedJsonLd: async (): Promise<null> => null,
  createManagedMetadata: vi.fn(),
}))
vi.mock('@/lib/site/official-cms', () => ({ getOfficialBlogPost: vi.fn() }))

const layout = {
  enabled: true,
  primary: 'See the scope',
  target: 'Scope',
  blocks: [
    {
      id: 'note',
      kind: 'summary',
      after: 'Scope',
      title: 'Key takeaways',
      body: 'Confirm the budget',
    },
  ],
}
async function render(
  readingLayout: Record<string, unknown>,
  renderMode: 'markdown' | 'html' | 'template' = 'markdown',
  slug = 'technical-proposal-format',
) {
  vi.mocked(getOfficialBlogPost).mockResolvedValue({
    slug,
    renderMode,
    title: 'Sample',
    readingLayout,
    tags: [],
    sections: [],
    faqItems: [],
    relatedPosts: [],
    htmlContent: '<p>HTML body</p>',
    markdownContent: '## Scope\n\nBuyer requirements\n\n## Terms\n\nDelivery',
    publishedAt: 'Dec 3, 2026',
    updatedAt: '2026-12-14',
    coverImage: null,
    ogImage: null,
  })
  const html = renderToStaticMarkup(await BlogPostPage({ params: Promise.resolve({ slug }) }))
  return new DOMParser().parseFromString(html, 'text/html')
}
it('renders anchors and editable notes in the selected chapter, with the sample publication date', async () => {
  const d = await render(layout)
  expect(d.querySelectorAll('h1')).toHaveLength(1)
  expect(d.querySelector('.tpWord')?.getAttribute('href')).toBe('#scope')
  expect(d.querySelector('#scope')).toBeTruthy()
  const text = d.querySelector('.tpText')!.textContent!
  expect(text).toMatch(/Buyer requirements.*Confirm the budget.*Terms/s)
  expect(d.querySelector('.tpMeta time')?.getAttribute('datetime')).toBe('2026-12-03')
  expect(
    (await render(layout, 'markdown', 'another-post')).querySelector('.tpMeta')?.textContent,
  ).not.toContain('Published')
})
it('keeps the old renderer when disabled or invalid and never opts legacy modes into the layout', async () => {
  for (const d of [
    await render({ ...layout, enabled: false }),
    await render({ ...layout, trialUrl: 'javascript:void(0)' }),
    await render(layout, 'html'),
    await render(layout, 'template'),
  ])
    expect(d.querySelector('.tpGrid')).toBeNull()
})
it('checks renamed sections, repeated headings and link schemes', () => {
  expect(headings('## Scope\n\n## Scope')).toEqual(['Scope', 'Scope (2)'])
  expect(invalid(settings.parse(layout), ['Scope'])).toBe('')
  expect(invalid(settings.parse(layout), ['Terms'])).toBeTruthy()
  expect(settings.safeParse({ ...layout, caseUrl: '//example.com' }).success).toBe(false)
})
