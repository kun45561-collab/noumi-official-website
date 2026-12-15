import { describe, it, expect, vi } from 'vitest'
import { addBenchmarkSummary } from '@/app/(frontend)/compare/ComparePage'
import overview from '@/app/(frontend)/compare/overview.json'
import { comparePageSeeds, renderComparePage } from '@/lib/site/compare-content'
import pages from '@/lib/site/prototype/pages.json'
import { visibleQuestions, pageGraph } from '@/lib/site/page-evidence'

vi.mock('server-only', () => ({}))

describe('comparison evidence', () => {
  it('preserves the complete original chart on the overview and every product page', () => {
    const figure = /<figure class="bv-benchmark">[\s\S]*?<\/figure>/
    for (const html of [
      overview.html,
      ...comparePageSeeds.map((seed) => renderComparePage(seed).html),
    ]) {
      const original = html.match(figure)?.[0]
      expect(original).toContain('Other agents')
      const updated = addBenchmarkSummary(html)
      expect(updated.match(figure)?.[0]).toBe(original)
      const copy = updated.replace(figure, '')
      expect(copy).not.toContain('Other agents')
      expect(copy).toContain("Noumi's accuracy ranged from 80% to 95% across individual cases.")
      expect(copy).toContain('50% for Claude Opus 5.5')
      expect(copy).toContain('45% for ChatGPT (GPT-6.2 Astra)')
      expect(copy.match(/124 cases came from Noumi users and business customers/g)).toHaveLength(1)
      expect(copy).toContain('Evaluated by Noumi in November 2026.')
    }
  })
})
describe('structured content', () => {
  it('publishes the same questions and answers users can expand', () => {
    const html = pages['/faqs'].html
    const doc = new DOMParser().parseFromString(html, 'text/html')
    const questions = visibleQuestions(html)
    const normalize = (text: string) => text.replace(/\s+/g, ' ').trim()
    expect(questions).toHaveLength(14)
    expect(questions.map((q) => [q.name, q.acceptedAnswer.text])).toEqual(
      Array.from(doc.querySelectorAll('details[data-prototype-faq]'), (d) => [
        normalize(d.querySelector('summary')!.textContent!),
        normalize(d.querySelector('.faq-answer')!.textContent!),
      ]),
    )
    const json = pageGraph('/faqs', { '@type': 'FAQPage' }, { questions })
    expect(JSON.stringify(json).match(/"FAQPage"/g)).toHaveLength(1)
  })
})
