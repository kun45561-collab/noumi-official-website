// Server-side index: only the current page's three tasks cross the client boundary.
import office from './OfficeWorks.json'
import projects from './ProjectWorks.json'
import research from './ResearchWorks.json'
import messages from './MessageWorks.json'

type Task = {
  label: string
  summary: string
  title: string
  prompt: string
  working: string
  complete: string
  result: string
  emphasis?: string
}

type DocumentTask = Task & {
  focus?: number[]
  second?: number[]
  mark?: string
  reveal?: number[][]
}
type MessageTask = Task & {
  author: string
  quote: string
  reference: string
  detail: string
  draft?: string
}
export type ExampleTask = DocumentTask | MessageTask
const library: Record<string, ExampleTask[]> = { ...office, ...projects, ...research, ...messages }

export function examplesFor(slug: string) {
  return library[slug]
}
