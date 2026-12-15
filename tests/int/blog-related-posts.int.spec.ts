import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/site/payload-client', () => ({
  getSitePayloadClient: vi.fn(),
}))

import { BlogPosts } from '@/collections/BlogPosts'
import { OfficialBetaBanner } from '@/components/site/official/OfficialBetaBanner'
import {
  selectFallbackBlogRelatedPosts,
  type OfficialBlogPostSummary,
} from '@/lib/site/official-cms'

function post(
  slug: string,
  title: string,
  tags: string[] = ['Presales'],
): OfficialBlogPostSummary {
  return {
    slug,
    title,
    tags,
    coverImage: null,
  }
}

describe('blog related posts & presales banner', () => {
  it('picks 3 same-tag and presales ICP posts while excluding off-ICP HR/investing/marketing slugs', () => {
    const current = post('how-to-use-ai-for-rfps', 'How to Use AI for RFPs', ['Presales'])
    const pool: OfficialBlogPostSummary[] = [
      current,
      post('what-is-ai-in-hr', 'What Is AI in HR?', ['Presales']),
      post('best-ai-marketing-tools', 'Best AI Marketing Tools', ['Presales']),
      post(
        'best-ai-tools-for-investment-analysts',
        'Best AI Tools for Investment Analysts',
        ['Presales'],
      ),
      post('requirement-traceability-matrix', 'Requirement Traceability Matrix', ['Presales']),
      post('generic-workspace-guide', 'Generic Workspace Guide', ['Presales']),
      post('technical-proposal-format', 'Technical Proposal Format', ['Presales']),
      post('loopio-alternatives', 'Loopio Alternatives', ['Comparison']),
      post('rfp-response-format', 'RFP Response Format', ['Presales']),
    ]

    const selected = selectFallbackBlogRelatedPosts(current, pool)
    expect(selected.map((item) => item.slug)).toEqual([
      'requirement-traceability-matrix',
      'technical-proposal-format',
      'rfp-response-format',
    ])
  })

  it('fills up to 3 posts across presales and non-off-ICP tiers and deduplicates slugs', () => {
    const current = post('ai-solutions-engineer', 'AI Solutions Engineer', ['Solutions Engineering'])
    const pool: OfficialBlogPostSummary[] = [
      post('how-to-use-ai-in-hr', 'How to Use AI in HR', ['Guides']),
      post('how-to-use-ai-for-due-diligence', 'How to Use AI for Due Diligence', ['Guides']),
      post('best-seo-content-writer-tools', 'Best SEO Content Writer Tools', ['Guides']),
      post('how-to-build-a-poc-fast-with-ai', 'How to Build a PoC Fast with AI', ['Guides']),
      post('how-to-build-a-poc-fast-with-ai', 'Duplicate PoC Post', ['Guides']),
      post('best-ai-tools-for-solutions-engineers', 'Best AI Tools for Solutions Engineers', [
        'Solutions Engineering',
      ]),
      post('what-is-a-context-window-in-ai', 'What Is a Context Window in AI?', ['AI Basics']),
    ]

    const selected = selectFallbackBlogRelatedPosts(current, pool)
    expect(selected.map((item) => item.slug)).toEqual([
      'best-ai-tools-for-solutions-engineers',
      'how-to-build-a-poc-fast-with-ai',
      'what-is-a-context-window-in-ai',
    ])
  })

  it('unlocks relatedPosts in Payload admin for both markdown and template blog posts', () => {
    const field = BlogPosts.fields.find(
      (entry) => 'name' in entry && entry.name === 'relatedPosts',
    )
    expect(field).toBeDefined()
    const condition = field && 'admin' in field ? field.admin?.condition : undefined
    expect(typeof condition).toBe('function')
    expect(condition?.({}, { renderMode: 'markdown' }, {} as never)).toBe(true)
    expect(condition?.({}, { renderMode: 'template' }, {} as never)).toBe(true)
    expect(condition?.({}, { renderMode: 'html' }, {} as never)).toBe(false)
  })

  it('links the top banner to the presales resource library instead of the legacy HR article', () => {
    const html = renderToStaticMarkup(createElement(OfficialBetaBanner))
    expect(html).toContain('href="/resources"')
    expect(html).toContain('Free Presales Library: 165 RFP Templates')
    expect(html).not.toContain('/blog/what-is-ai-in-hr')
  })
})
