import records from './usecase-library-records.json'
import { reviewExamples } from './usecase-library-review-examples'

export type ExampleFile = {
  label: string
  url: string
  kind: string
  filename?: string
  format?: string
  caption: string
  preview?: string
  previews: { src: string; caption: string; page?: number; width?: number; height?: number }[]
}

export type LibraryExample = {
  id: string
  slug: string
  publicSlug: string
  name: string
  alias: string
  category: string
  alsoIn: string[]
  related: string[]
  tags: string[]
  initialViews: number
  localViewBaseline?: number
  summary: string
  alt: string
  source: {
    playbook?: number
    home?: string
    project?: string
    outputFolder?: string
    notes?: boolean
  }
  evidence?: { title: string; description: string; pages: ExampleFile['previews'] }
  promptHighlights?: string[]
  resultHighlights?: string[]
  followUp?: { firstReply: string; request: string }
  prompt: string
  result: string
  duration: string
  inputs: string[]
  files: ExampleFile[]
  groups?: { name: string; count: number }[]
  total?: number
  selected?: number
  memory: { mode: string; short: string; text: string } | null
}

// The original launch set is also the input to the historical CMS migration.
export const USECASE_EXAMPLES: LibraryExample[] = records
export const USECASE_CATALOG: LibraryExample[] = [...USECASE_EXAMPLES, ...reviewExamples]
export const exampleBySlug = (slug: string) =>
  USECASE_CATALOG.find((example) => example.slug === slug || example.publicSlug === slug)
const coverBasename = (slug: string) =>
  slug === 'bpmn-swimlane-diagram' ? 'bpmn-ownership-handoff' : slug
export const libraryCover = (slug: string) =>
  slug === 'architecture-deployment-diagrams'
    ? '/assets/usecases-gallery/assets/cases/architecture-network-topology.svg'
    : `/assets/usecase-library/${coverBasename(slug)}-library.webp`
export const libraryShare = (slug: string) =>
  `/assets/usecase-library/${coverBasename(slug)}-share.jpg`
