import { describe, expect, it } from 'vitest'
import { resourceIndex, resourceMatches, resourceScore, resourceTerms } from '@/lib/site/free-library-search'

describe('Free Library search', () => {
  it.each([
    ['How do I define success criteria for a proof of concept?', 'define PoC success criteria'],
    ['free mutual close plan spreadsheet download', 'Mutual close plan XLSX'],
    ['quarterly business review deck', 'QBR PPTX'],
    ['cloud vs on premise TCO', 'cloud vs on-premises total cost of ownership'],
    ['how to handle objections', 'objection handling'],
    ['SC-01 SSO', 'test SC-01 for SSO'],
  ])('matches the task in %s', (question, terms) => {
    expect(resourceMatches(resourceIndex([terms]), resourceTerms(question))).toBe(true)
  })

  it('keeps short identifiers and meaningful constraints', () => {
    const index = resourceIndex(['Sales email template'])
    expect(resourceMatches(index, resourceTerms('AI'))).toBe(false)
    expect(resourceMatches(index, resourceTerms('sales email Excel template'))).toBe(false)
    expect(resourceTerms('  Free download ')).toEqual([])
    expect(resourceTerms('IT')).toEqual(['it'])
  })

  it('respects the requested format when the deliverable is the same', () => {
    const score = (type: string, q: string) => resourceScore('RFP matrix', 'rfp-matrix', resourceTerms(q), type)
    for (const [preferred, other] of [['skill', 'template'], ['template', 'skill']]) {
      const q = 'RFP matrix ' + preferred
      expect(score(preferred, q)).toBeGreaterThan(score(other, q))
    }
  })
})
