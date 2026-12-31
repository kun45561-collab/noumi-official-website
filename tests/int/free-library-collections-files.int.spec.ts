import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { bySlug } from '@/lib/site/free-library'
import supplements from '@/lib/site/free-library-supplements.json'

describe('Multi-file resource previews', () => {
  for (const [slug, extras, formats] of [
    [
      'swimlane-diagram-template',
      [
        'three-team-handoff.png',
        'installation-handoff.png',
        'network-tree-original.png',
        'network-tree-redraw.drawio',
        'network-tree-redraw.png',
      ],
      ['drawio', 'drawio'],
    ],
    [
      'software-proposal-template',
      ['subscription.docx', 'store-pricing.xlsx', 'quote-check.pdf'],
      ['docx', 'docx'],
    ],
    [
      'consulting-diagnostic-report-example',
      ['consulting-report-template.docx', 'consulting-report-example.docx'],
      ['pdf', 'pdf'],
    ],
    [
      'requirements-workshop-readout-example',
      ['requirements-workshop-report-template.docx', 'requirements-workshop-report-example.docx'],
      ['pdf', 'pdf'],
    ],
    [
      'how-to-write-acceptance-criteria-in-given-when-then',
      ['acceptance-criteria-template.xlsx', 'acceptance-criteria-example.xlsx'],
      ['pdf', 'pdf'],
    ],
    [
      'phased-software-rollout-proposal-example',
      ['phased-rollout-plan-template.xlsx', 'phased-rollout-plan-example.xlsx'],
      ['pdf', 'pdf'],
    ],
    [
      'how-to-choose-between-fixed-fee-and-time-and-materials',
      [
        'fixed-fee-vs-time-and-materials-calculator.xlsx',
        'fixed-fee-vs-time-and-materials-example.xlsx',
      ],
      ['pdf', 'pdf'],
    ],
  ] as const) {
    it('retains each original file and separate preview in ' + slug, () => {
      const item = bySlug(slug)!
      const pair = [item.file!, item.companion!.file]
      expect(pair.map((path) => path.split('.').at(-1))).toEqual(formats)
      const files = supplements[slug].files
      expect(files.map((file) => file.path)).toEqual(
        extras.map((name) => slug + '/supplements/' + name),
      )
      const downloads = [...pair, ...files.map((file) => file.path)]
      expect(new Set(downloads).size).toBe(2 + extras.length)
      for (const file of files) {
        expect(file.pages.length).toBeGreaterThan(0)
        expect(file.pageLabels).toHaveLength(file.pages.length)
        expect(file.pageAlts).toHaveLength(file.pages.length)
        expect(file.pageSizes).toHaveLength(file.pages.length)
      }
      for (const path of [...downloads, ...files.flatMap((file) => file.pages)]) {
        expect(existsSync(join(process.cwd(), 'public/assets/free-library', path)), path).toBe(true)
      }
    })
  }
})
