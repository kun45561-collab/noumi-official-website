import { describe, expect, it } from 'vitest'
import { pageSize, resourcePage } from '@/lib/site/free-library-pagination'

describe('Free Library page ranges', () => {
  it('covers the collection in order without duplicates, empty pages, or omissions', () => {
    for (const count of [1, pageSize, pageSize + 1, 76, 89, 165]) {
      const ids = Array.from({ length: count }, (_, i) => i)
      const { pages } = resourcePage(null, count)
      const result = []
      for (let n = 1; n <= pages; n++) {
        const { page, start, end } = resourcePage(String(n), count)
        expect(page).toBe(n)
        expect(end - start).toBeGreaterThan(0)
        expect(end - start).toBeLessThanOrEqual(pageSize)
        result.push(...ids.slice(start, end))
      }
      expect(result).toEqual(ids)
    }
  })

  it('contains out-of-range links and handles zero search results', () => {
    expect(resourcePage('999', 165)).toEqual({ page: 7, pages: 7, start: 144, end: 165 })
    expect(resourcePage('2', 0)).toEqual({ page: 1, pages: 1, start: 0, end: 0 })
    for (const raw of [undefined, '', '0', '-1', '1.5', '2nd', 'Infinity']) {
      expect(resourcePage(raw, 165).page).toBe(1)
    }
  })
})
