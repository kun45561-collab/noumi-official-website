import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

import chatgpt from '@/app/(frontend)/compare/chatgpt.json'
import proofCopy from '@/lib/site/compare-proof-copy.json'
import { comparePageSeeds, getCompareSeed, renderComparePage } from '@/lib/site/compare-content'

function documentFor(slug: string) {
  return new DOMParser().parseFromString(renderComparePage(getCompareSeed(slug)!).html, 'text/html')
}

describe('comparison content catalogue', () => {
  it('covers all 17 products with the eight approved dimensions', () => {
    expect(comparePageSeeds).toHaveLength(17)
    expect(new Set(comparePageSeeds.map((page) => page.slug)).size).toBe(17)
    for (const page of comparePageSeeds) {
      expect(page.rows.map((row) => row.dimension)).toEqual([
        'Built for',
        'RFP requirements review',
        'Complex document parsing',
        'Knowledge & memory',
        'Professional Skills',
        'Deliverables',
        'The complete deal',
        'Getting started & pricing',
      ])
      expect(page.lead).not.toMatch(/[\u3400-\u9fff]/u)
      expect(JSON.stringify(page.rows)).not.toMatch(/[\u3400-\u9fff]/u)
      expect(page.rows.every((row) => row.noumi && row.competitor)).toBe(true)
    }
    expect(getCompareSeed('noumi-vs-missing')).toBeUndefined()
  })

  it('preserves the approved copy and emphasis in the rendered table', () => {
    const page = getCompareSeed('noumi-vs-sifthub')!
    const doc = documentFor(page.slug)
    expect(doc.querySelector('.ed-hero-copy > p')?.textContent).toBe(page.lead.replaceAll('**', ''))
    expect(doc.querySelector('.ed-hero-copy > p strong')?.textContent).toBe(
      'team-wide RFP responses and sales enablement',
    )
    expect(doc.querySelectorAll('.ed-compare-table tbody tr')).toHaveLength(8)
    expect(doc.querySelector('.ed-comparison-heading > h2')?.textContent).toBe(
      `Noumi vs ${page.competitor}: ${page.sectionTitle}`,
    )
    expect(
      documentFor('noumi-vs-chatgpt').querySelector('.ed-compare-table tbody tr:last-child')
        ?.textContent,
    ).toContain('Built for presales value out of the box.')
  })

  it('tailors the five proof sections to each competitor while preserving underlying evidence', () => {
    const original = new DOMParser().parseFromString(chatgpt.html, 'text/html')
    const sections = {
      accuracy: '#accuracy',
      evidence: '#evidence',
      parsing: '#document-understanding',
      outputs: '#sample-files',
      change: '#deal-change',
    } as const
    const titles = new Set<string>()
    const contexts = new Set<string>()
    const attributes = (root: Element) =>
      [...root.querySelectorAll('[src], [href]')].map((node) => [
        node.getAttribute('src'),
        node.getAttribute('href'),
      ])

    for (const content of comparePageSeeds) {
      const copy = proofCopy[content.slug as keyof typeof proofCopy]
      expect(copy).toBeDefined()
      const rendered = renderComparePage(content)
      const doc = new DOMParser().parseFromString(rendered.html, 'text/html')
      for (const key of Object.keys(sections) as (keyof typeof sections)[]) {
        const previous = original.querySelector(sections[key])!
        const current = doc.querySelector(sections[key])!
        const heading = current.querySelector('h2')?.textContent
        expect(heading).toBe(copy[key].title)
        expect(titles.has(heading!)).toBe(false)
        titles.add(heading!)
        expect(current.textContent).toContain(copy[key].context)
        expect(contexts.has(copy[key].context)).toBe(false)
        contexts.add(copy[key].context)
        expect(attributes(current)).toEqual(attributes(previous))
        for (const paragraph of previous.querySelectorAll('p')) {
          expect(current.textContent).toContain(paragraph.textContent)
        }
      }
      expect(doc.querySelector('#accuracy .bv-benchmark')?.innerHTML).toBe(
        original.querySelector('#accuracy .bv-benchmark')?.innerHTML,
      )
      expect(doc.querySelector('#evidence img')?.getAttribute('alt')).toBe(copy.alt.contract)
      expect(doc.querySelector('#document-understanding img[alt]')?.getAttribute('alt')).toBe(
        copy.alt.architecture,
      )
      expect(
        doc.querySelector('#sample-files img[src$="proposal-24.webp"]')?.getAttribute('alt'),
      ).toBe(copy.alt.proposal)
      expect(
        doc.querySelector('#sample-files img[src$="requirements-sheet.webp"]')?.getAttribute('alt'),
      ).toBe(copy.alt.matrix)
      expect(doc.querySelector('#deal-change img[src$="response.webp"]')?.getAttribute('alt')).toBe(
        copy.alt.response,
      )
      expect(rendered.path).toBe(`/compare/${content.slug}`)
      expect(rendered.schema['@graph'][0]['@id']).toBe(`https://noumi.ai${rendered.path}`)
      if (content.competitor !== 'ChatGPT') {
        expect(doc.querySelector('.ed-questions')?.textContent).not.toContain('ChatGPT')
      }
    }
    expect(titles.size).toBe(85)
    expect(contexts.size).toBe(85)
  })

  it('uses local brand assets that exist', () => {
    for (const content of comparePageSeeds) {
      expect(fs.existsSync(path.join(process.cwd(), 'public', content.logo!))).toBe(true)
    }
  })

  it('publishes page-specific questions and matches their visible text in structured data', () => {
    const seen = new Set<string>()
    for (const page of comparePageSeeds) {
      const rendered = renderComparePage(page)
      const doc = new DOMParser().parseFromString(rendered.html, 'text/html')
      const details = [...doc.querySelectorAll('.ed-questions details')]
      expect(details.length).toBe(page.faqs.length)
      expect(details.filter((item) => item.hasAttribute('open'))).toEqual([details[0]])
      for (const { question } of page.faqs) {
        expect(seen.has(question)).toBe(false)
        seen.add(question)
      }
      expect(rendered.schema['@graph']).toContainEqual({
        '@type': 'FAQPage',
        mainEntity: details.map((item) => ({
          '@type': 'Question',
          name: item.querySelector('summary')?.textContent,
          acceptedAnswer: { '@type': 'Answer', text: item.querySelector('p')?.textContent },
        })),
      })
    }
    const original = new DOMParser().parseFromString(chatgpt.html, 'text/html')
    expect(documentFor('noumi-vs-chatgpt').querySelector('.ed-questions')?.innerHTML).toBe(
      original.querySelector('.ed-questions')?.innerHTML,
    )
  })

  it('keeps the hero, table, demonstrations and FAQ as separate top-level sections', () => {
    for (const content of comparePageSeeds) {
      const doc = documentFor(content.slug)
      expect(doc.querySelectorAll('h1')).toHaveLength(1)
      expect(doc.querySelector('h1')?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
        `Noumi vs ${content.competitor}`,
      )
      expect(doc.querySelector('.ed-detail-intro')?.nextElementSibling?.id).toBe('comparison')
      for (const selector of [
        '#comparison',
        '#accuracy',
        '#evidence',
        '#document-understanding',
        '#sample-files',
        '#deal-change',
        '.ed-questions',
      ]) {
        expect(doc.querySelector(selector)?.parentElement).toBe(doc.body)
      }
      expect(doc.querySelectorAll('.ed-detail-intro > figure.nh-hero')).toHaveLength(1)
      expect(doc.querySelectorAll('.ed-questions details').length).toBeGreaterThanOrEqual(5)
    }
  })

  it('escapes CMS copy and rejects arbitrary logo URLs', () => {
    const content = {
      ...getCompareSeed('noumi-vs-sifthub')!,
      competitor: '<img src=x onerror=alert(1)>',
      lead: '**Safe** <script>alert(1)</script>',
      logo: '" onerror="alert(1)',
      rows: [{ dimension: '<svg onload=alert(1)>', noumi: '<iframe src=x>', competitor: 'Text' }],
      faqs: [
        {
          question: '<script>Question</script>',
          answer: '[unsafe](javascript:evil) <iframe src=x>',
        },
      ],
    }
    const rendered = renderComparePage(content)
    const doc = new DOMParser().parseFromString(rendered.html, 'text/html')
    expect(doc.querySelector('.ed-hero-copy > p strong')?.textContent).toBe('Safe')
    expect(doc.querySelector('script, iframe, [onerror], [onload]')).toBeNull()
    expect(doc.querySelector('.ed-questions a')).toBeNull()
    expect(doc.querySelector('.ed-hero-copy > p')?.textContent).toBe(
      'Safe <script>alert(1)</script>',
    )
  })
})
