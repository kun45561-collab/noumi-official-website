import type { LibraryExample } from '@/lib/site/usecase-library-examples'
import { outputFormat } from './workspace/FileIcon'

export type CardOutput = { format: string; label: string; count: number }

const labels: Record<string, string> = {
  word: 'Word',
  excel: 'Excel',
  ppt: 'PowerPoint',
  html: 'HTML',
  md: 'Markdown',
  pdf: 'PDF',
  csv: 'CSV',
  image: 'Image',
  diagram: 'Diagram',
  link: 'Web link',
}

const webLabels: Record<string, string> = {
  'customer-discovery-research': 'Research report',
  'interactive-prototype-from-frd': 'Interactive prototype',
  'use-cases-gallery-website': 'Website',
}

export function cardOutputs({ files, slug }: Pick<LibraryExample, 'files' | 'slug'>): CardOutput[] {
  // A link to a package is an alternate way to open its files, not another output.
  const artifacts = files.filter((file) => file.kind !== 'link')
  const groups = new Map<string, CardOutput>()
  for (const file of artifacts.length ? artifacts : files) {
    const format = outputFormat(file)
    let label = labels[format] ?? 'File'
    if (format === 'link') label = webLabels[slug] ?? label
    if (format === 'diagram' && file.filename?.toLowerCase().endsWith('.drawio')) label = 'Draw.io'
    const group = groups.get(label)
    if (group) group.count++
    else groups.set(label, { format, label, count: 1 })
  }
  return Array.from(groups.values())
}
