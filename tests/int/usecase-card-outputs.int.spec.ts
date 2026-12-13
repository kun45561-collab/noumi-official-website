import { describe, expect, it } from 'vitest'
import { cardOutputs } from '@/components/site/usecase-library/card-outputs'
import { USECASE_EXAMPLES, exampleBySlug } from '@/lib/site/usecase-library-examples'

describe('Use case card outputs', () => {
  it('accounts for every deliverable without counting package links twice', () => {
    for (const example of USECASE_EXAMPLES) {
      const artifacts = example.files.filter((f) => f.kind !== 'link')
      const outputs = cardOutputs(example)
      expect(outputs.length).toBeGreaterThan(0)
      expect(outputs.reduce((n, out) => n + out.count, 0)).toBe(artifacts.length || example.files.length)
      expect(new Set(outputs.map((o) => o.label)).size).toBe(outputs.length)
      expect(outputs.map((o) => o.label)).not.toContain('File')
    }
  })

  it('uses the demonstrated format, even for previews served as images', () => {
    const get = (slug: string) => cardOutputs(exampleBySlug(slug)!)
    expect(get('solution-proposal')).toEqual([
      { format: 'word', label: 'Word', count: 1 },
      { format: 'excel', label: 'Excel', count: 2 },
    ])
    expect(get('document-translation').map((o) => o.label)).toEqual(['Word', 'PowerPoint', 'Excel'])
    expect(get('ai-bpmn-generator')[0].label).toBe('Draw.io')
    expect(get('ai-prototype-generator')[0]).toMatchObject({ format: 'link', label: 'Interactive prototype' })
  })
})
